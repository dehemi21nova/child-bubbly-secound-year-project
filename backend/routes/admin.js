const express = require('express');
const {profilePicture} = require('../middleware/uploads');
const router = express.Router();
const User = require('../models/User');
const Class = require('../models/Class');

function accountByRole(role, deactivate = false) {
    return async (req, res, next) => {
        try {
            const id = req.params.studentId || req.params.teacherId;
            const label = role === 'student' ? 'Student' : 'Teacher';
            const user = await User.findOne({_id:id, role});
            if (!user) return res.status(404).json({success:false, message:label + ' not found'});
            if (!deactivate) return res.json({success:true, data:user.getPublicProfile()});
            user.isActive = false;
            await user.save();
            return res.json({success:true, message:label + ' deleted successfully'});
        } catch (error) {
            next(error);
        }
    };
}
const { 
    createUser, 
    getAllUsers, 
    updateUserStatus,
    updateUser,
    getDashboardStats,
    getAdminProfile,
    updateAdminProfile 
} = require('../controllers/adminController');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

// All admin routes require authentication and admin role
router.use(authMiddleware);
router.use(roleMiddleware(['admin']));

// @route   POST /api/admin/users
// @desc    Create new student or teacher
// @access  Private (Admin only)
router.post('/users', createUser);

// @route   POST /api/admin/create-user
// @desc    Create new student or teacher (alternative endpoint)
// @access  Private (Admin only)
router.post('/create-user', createUser);

// @route   GET /api/admin/users
// @desc    Get all students and teachers
// @access  Private (Admin only)
router.get('/users', getAllUsers);

// @route   PUT /api/admin/users/:userId/status
// @desc    Update user status (activate/deactivate)
// @access  Private (Admin only)
router.put('/users/:userId/status', updateUserStatus);

// @route   PUT /api/admin/users/:userId
// @desc    Update user data
// @access  Private (Admin only)
router.put('/users/:userId', updateUser);

// @route   PUT /api/admin/students/:studentId
// @desc    Update student data (alias for users)
// @access  Private (Admin only)
router.put('/students/:studentId', (req, res, next) => {
    req.params.userId = req.params.studentId;
    updateUser(req, res, next);
});

// @route   GET /api/admin/dashboard
// @desc    Get dashboard statistics
// @access  Private (Admin only)
router.get('/dashboard', getDashboardStats);

// @route   GET /api/admin/fees/stats
// @desc    Get fees statistics
// @access  Private (Admin only)
router.get('/fees/stats', async (req, res) => {
    try {
        
        // Get total active students for fee calculation
        const totalActiveStudents = await User.countDocuments({ 
            role: 'student', 
            isActive: true 
        });
        
        // Mock calculation based on students (Rs. 2000 per student per month)
        const feePerStudent = 2000;
        const totalExpectedFees = totalActiveStudents * feePerStudent;
        
        // Mock data for demonstration - in real app this would come from payments table
        const collectedFees = Math.floor(totalExpectedFees * 0.63); // 63% collected
        const pendingFees = totalExpectedFees - collectedFees;
        const collectionPercentage = Math.round((collectedFees / totalExpectedFees) * 100);
        
        res.status(200).json({
            success: true,
            data: {
                totalExpected: totalExpectedFees,
                collected: collectedFees,
                pending: pendingFees,
                collectionPercentage: collectionPercentage,
                totalStudents: totalActiveStudents,
                feePerStudent: feePerStudent
            }
        });
    } catch (error) {
        console.error('Get fees stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// @route   GET /api/admin/students
// @desc    Get all students
// @access  Private (Admin only)
router.get('/students', (req, res, next) => {
    req.query.role = 'student'; // Force role to be student only
    getAllUsers(req, res, next);
});

// @route   GET /api/admin/students/stats
// @desc    Get student statistics
// @access  Private (Admin only)
router.get('/students/stats', getDashboardStats);

// @route   GET /api/admin/students/:studentId
// @desc    Get individual student data
// @access  Private (Admin only)
router.get('/students/:studentId', accountByRole('student'));

// ============ TEACHER ROUTES ============

// @route   GET /api/admin/teachers
// @desc    Get all teachers
// @access  Private (Admin only)
router.get('/teachers', (req, res, next) => {
    req.query.role = 'teacher'; // Force role to be teacher only
    getAllUsers(req, res, next);
});

// @route   GET /api/admin/teachers/stats
// @desc    Get teacher statistics
// @access  Private (Admin only)
router.get('/teachers/stats', async (req, res) => {
    try {
        
        const total = await User.countDocuments({ role: 'teacher', isActive: true });
        const active = total;
        const inactive = await User.countDocuments({ role: 'teacher', isActive: false });
        
        res.status(200).json({
            success: true,
            data: {
                total,
                active,
                inactive
            }
        });
    } catch (error) {
        console.error('Get teacher stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// @route   GET /api/admin/teachers/:teacherId
// @desc    Get individual teacher data
// @access  Private (Admin only)
router.get('/teachers/:teacherId', accountByRole('teacher'));

// @route   PUT /api/admin/teachers/:teacherId
// @desc    Update teacher data
// @access  Private (Admin only)
router.put('/teachers/:teacherId', (req, res, next) => {
    req.params.userId = req.params.teacherId;
    updateUser(req, res, next);
});

// @route   DELETE /api/admin/students/:studentId
// @desc    Delete student (soft delete)
// @access  Private (Admin only)
router.delete('/students/:studentId', accountByRole('student', true));

// @route   PUT /api/admin/teachers/:teacherId/status
// @desc    Update teacher status (activate/deactivate)
// @access  Private (Admin only)
router.put('/teachers/:teacherId/status', (req, res, next) => {
    req.params.userId = req.params.teacherId;
    updateUserStatus(req, res, next);
});

// @route   DELETE /api/admin/teachers/:teacherId
// @desc    Delete teacher (soft delete)
// @access  Private (Admin only)
router.delete('/teachers/:teacherId', accountByRole('teacher', true));

// @route   GET /api/admin/inactive-users
// @desc    Get all inactive users (students and teachers)
// @access  Private (Admin only)
router.get('/inactive-users', async (req, res) => {
    try {
        
        const inactiveUsers = await User.find({ 
            isActive: false,
            role: { $in: ['student', 'teacher'] }
        }).sort({ updatedAt: -1 });
        
        res.status(200).json({
            success: true,
            data: inactiveUsers.map(user => ({
                ...user.getPublicProfile(),
                deactivatedAt: user.updatedAt
            }))
        });
    } catch (error) {
        console.error('Get inactive users error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// @route   PUT /api/admin/users/:userId/restore
// @desc    Restore inactive user (reactivate)
// @access  Private (Admin only)
router.put('/users/:userId/restore', async (req, res) => {
    try {
        const { userId } = req.params;
        
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }
        
        // Reactivate the user
        user.isActive = true;
        await user.save();
        
        res.status(200).json({
            success: true,
            message: `${user.role.charAt(0).toUpperCase() + user.role.slice(1)} restored successfully`,
            data: user.getPublicProfile()
        });
    } catch (error) {
        console.error('Restore user error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// @route   DELETE /api/admin/users/:userId/permanent
// @desc    Permanently delete inactive user (hard delete)
// @access  Private (Admin only)
router.delete('/users/:userId/permanent', async (req, res) => {
    try {
        const { userId } = req.params;
        
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }
        
        // Only allow permanent deletion of inactive users
        if (user.isActive) {
            return res.status(400).json({
                success: false,
                message: 'Cannot permanently delete active users. Deactivate first.'
            });
        }
        
        const userName = `${user.firstName} ${user.lastName}`;
        const userRole = user.role;
        
        // Permanently delete the user
        await User.findByIdAndDelete(userId);
        
        res.status(200).json({
            success: true,
            message: `${userRole.charAt(0).toUpperCase() + userRole.slice(1)} "${userName}" permanently deleted`
        });
    } catch (error) {
        console.error('Permanent delete user error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// @route   DELETE /api/admin/cleanup-inactive
// @desc    Bulk cleanup inactive users older than specified days
// @access  Private (Admin only)
router.delete('/cleanup-inactive', async (req, res) => {
    try {
        const { days = 30 } = req.query; // Default to 30 days
        
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - parseInt(days));
        
        const result = await User.deleteMany({
            isActive: false,
            role: { $in: ['student', 'teacher'] },
            updatedAt: { $lt: cutoffDate }
        });
        
        res.status(200).json({
            success: true,
            message: `Cleanup completed. ${result.deletedCount} inactive users removed.`,
            deletedCount: result.deletedCount,
            cutoffDate
        });
    } catch (error) {
        console.error('Cleanup inactive users error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// @route   GET /api/admin/profile
// @desc    Get admin profile
// @access  Private (Admin only)
router.get('/profile', getAdminProfile);

// @route   PUT /api/admin/profile
// @desc    Update admin profile
// @access  Private (Admin only)
router.put('/profile', updateAdminProfile);

// @route   POST /api/admin/upload-profile-picture
// @desc    Upload admin profile picture
// @access  Private (Admin only)
router.post('/upload-profile-picture', profilePicture);

// @route   GET /api/admin/classes/available
// @desc    Get all available active classes with classId for student dropdown
// @access  Private (Admin only)
router.get('/classes/available', async (req, res) => {
    try {
        
        // Fetch all active classes
        const classes = await Class.find({ isActive: true })
            .select('classId name')
            .sort({ name: 1 });
        
        res.status(200).json({
            success: true,
            data: classes
        });
    } catch (error) {
        console.error('Get available classes error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

module.exports = router;