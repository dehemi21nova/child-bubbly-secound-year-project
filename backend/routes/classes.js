const express = require('express');
const router = express.Router();
const Class = require('../models/Class');
const User = require('../models/User');
const { authMiddleware } = require('../middleware/auth');

// @route   GET /api/classes/teachers/available
// @desc    Get all active teachers who are not assigned to any class
// @access  Private (Admin only)
router.get('/teachers/available', authMiddleware, async (req, res) => {
    try {
        // Only admin can view teachers
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Access denied. Admin privileges required.' });
        }

        // Get all active teachers with index number
        const activeTeachers = await User.find({ 
            role: 'teacher', 
            isActive: true 
        }).select('indexNo firstName lastName email');

        // Get all teachers already assigned to classes
        const assignedTeachers = await Class.find({ isActive: true })
            .select('teacherIndexNo')
            .distinct('teacherIndexNo');

        // Filter out assigned teachers
        const availableTeachers = activeTeachers.filter(teacher => 
            !assignedTeachers.includes(teacher.indexNo)
        );

        // Format response with index number as identifier
        const formattedTeachers = availableTeachers.map(teacher => ({
            indexNo: teacher.indexNo,
            name: `${teacher.firstName} ${teacher.lastName}`,
            firstName: teacher.firstName,
            lastName: teacher.lastName,
            email: teacher.email
        }));

        res.json({
            success: true,
            teachers: formattedTeachers
        });

    } catch (error) {
        console.error('Error fetching available teachers:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Server error while fetching teachers',
            error: error.message
        });
    }
});

// @route   GET /api/classes/count
// @desc    Get total class count
// @access  Private (Admin only)
router.get('/count', authMiddleware, async (req, res) => {
    try {
        // Only admin can view class count
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Access denied. Admin privileges required.' });
        }

        const count = await Class.countDocuments({ isActive: true });

        res.json({
            success: true,
            totalClasses: count
        });
    } catch (error) {
        console.error('Error getting class count:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Server error while getting class count' 
        });
    }
});

// @route   GET /api/classes
// @desc    Get all classes
// @access  Private (Admin only)
router.get('/', authMiddleware, async (req, res) => {
    try {

        // Only admin can view all classes
        if (!req.user || req.user.role !== 'admin') {

            return res.status(403).json({ message: 'Access denied. Admin privileges required.' });
        }

        const classes = await Class.find({ isActive: true })
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            classes: classes
        });
    } catch (error) {
        console.error('Error fetching classes:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Server error while fetching classes',
            error: error.message
        });
    }
});

// @route   POST /api/classes
// @desc    Create a new class
// @access  Private (Admin only)
router.post('/', authMiddleware, async (req, res) => {
    try {
        // Only admin can create classes
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Access denied. Admin privileges required.' });
        }

        const { classId, name, teacher, teacherIndexNo, teacherEmail, totalStudents } = req.body;

        // Validate required fields
        if (!classId || !name || !teacher) {
            return res.status(400).json({
                success: false,
                message: 'Class ID, class name, and teacher are required'
            });
        }

        // Validate classId format (must start with 'CLL')
        if (!classId.trim().startsWith('CLL')) {
            return res.status(400).json({
                success: false,
                message: 'Class ID must start with "CLL"'
            });
        }

        // Check if class name already exists
        const existingClass = await Class.findOne({ 
            name: name.trim(),
            isActive: true 
        });

        if (existingClass) {
            return res.status(400).json({
                success: false,
                message: 'A class with this name already exists'
            });
        }

        // Check if teacher is already assigned to another class
        if (teacherIndexNo) {
            const teacherAssigned = await Class.findOne({
                teacherIndexNo: teacherIndexNo,
                isActive: true
            });

            if (teacherAssigned) {
                return res.status(400).json({
                    success: false,
                    message: 'This teacher is already assigned to another class'
                });
            }
        }

        // Create new class
        const newClass = new Class({
            classId: classId.trim(),
            name: name.trim(),
            teacher: teacher.trim(),
            teacherIndexNo: teacherIndexNo || undefined,
            teacherEmail: teacherEmail ? teacherEmail.trim() : undefined,
            totalStudents: totalStudents || null,
            createdBy: req.user.userId
        });

        const savedClass = await newClass.save();

        res.status(201).json({
            success: true,
            message: 'Class created successfully',
            class: savedClass
        });

    } catch (error) {
        console.error('Error creating class:', error);
        
        // Handle duplicate key error
        if (error.code === 11000) {
            const field = Object.keys(error.keyPattern)[0];
            if (field === 'teacherIndexNo') {
                return res.status(400).json({
                    success: false,
                    message: 'This teacher is already assigned to another class'
                });
            }
            return res.status(400).json({
                success: false,
                message: `A class with this ${field} already exists`
            });
        }

        res.status(500).json({ 
            success: false, 
            message: 'Server error while creating class' 
        });
    }
});

// @route   PUT /api/classes/:id
// @desc    Update a class
// @access  Private (Admin only)
router.put('/:id', authMiddleware, async (req, res) => {
    try {
        // Only admin can update classes
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Access denied. Admin privileges required.' });
        }

        const { classId: newClassId, name, teacher, teacherIndexNo, teacherEmail, totalStudents } = req.body;
        const mongoId = req.params.id;

        // Validate required fields
        if (!newClassId || !name || !teacher) {
            return res.status(400).json({
                success: false,
                message: 'Class ID, class name, and teacher are required'
            });
        }

        // Validate classId format (must start with 'CLL')
        if (!newClassId.trim().startsWith('CLL')) {
            return res.status(400).json({
                success: false,
                message: 'Class ID must start with "CLL"'
            });
        }

        // Check if class exists
        const existingClass = await Class.findById(mongoId);
        if (!existingClass) {
            return res.status(404).json({
                success: false,
                message: 'Class not found'
            });
        }

        // Check if new name conflicts with other classes (excluding current class)
        const nameConflict = await Class.findOne({ 
            name: name.trim(),
            _id: { $ne: mongoId },
            isActive: true 
        });

        if (nameConflict) {
            return res.status(400).json({
                success: false,
                message: 'A class with this name already exists'
            });
        }

        // Check if new classId conflicts with other classes (excluding current class)
        const classIdConflict = await Class.findOne({
            classId: newClassId.trim(),
            _id: { $ne: mongoId },
            isActive: true
        });

        if (classIdConflict) {
            return res.status(400).json({
                success: false,
                message: 'This Class ID is already in use'
            });
        }

        // Check if new teacher is already assigned to another class (excluding current class)
        if (teacherIndexNo && teacherIndexNo !== existingClass.teacherIndexNo) {
            const teacherAssigned = await Class.findOne({
                teacherIndexNo: teacherIndexNo,
                _id: { $ne: mongoId },
                isActive: true
            });

            if (teacherAssigned) {
                return res.status(400).json({
                    success: false,
                    message: 'This teacher is already assigned to another class'
                });
            }
        }

        // Update class
        const updatedClass = await Class.findByIdAndUpdate(
            mongoId,
            {
                classId: newClassId.trim(),
                name: name.trim(),
                teacher: teacher.trim(),
                teacherIndexNo: teacherIndexNo || undefined,
                teacherEmail: teacherEmail ? teacherEmail.trim() : undefined,
                totalStudents: totalStudents || null
            },
            { returnDocument: 'after', runValidators: true }
        );

        res.json({
            success: true,
            message: 'Class updated successfully',
            class: updatedClass
        });

    } catch (error) {
        console.error('Error updating class:', error);
        
        // Handle duplicate key error
        if (error.code === 11000) {
            const field = Object.keys(error.keyPattern)[0];
            if (field === 'teacher') {
                return res.status(400).json({
                    success: false,
                    message: 'This teacher is already assigned to another class'
                });
            }
            return res.status(400).json({
                success: false,
                message: `A class with this ${field} already exists`
            });
        }

        res.status(500).json({ 
            success: false, 
            message: 'Server error while updating class' 
        });
    }
});

// @route   DELETE /api/classes/:id
// @desc    Delete a class (soft delete)
// @access  Private (Admin only)
router.delete('/:id', authMiddleware, async (req, res) => {
    try {
        // Only admin can delete classes
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Access denied. Admin privileges required.' });
        }

        const classId = req.params.id;

        // Check if class exists
        const existingClass = await Class.findById(classId);
        if (!existingClass) {
            return res.status(404).json({
                success: false,
                message: 'Class not found'
            });
        }

        // Soft delete (mark as inactive)
        await Class.findByIdAndUpdate(classId, { isActive: false });

        res.json({
            success: true,
            message: 'Class deleted successfully'
        });

    } catch (error) {
        console.error('Error deleting class:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Server error while deleting class' 
        });
    }
});

module.exports = router;