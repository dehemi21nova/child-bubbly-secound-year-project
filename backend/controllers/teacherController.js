const User = require('../models/User');
const Class = require('../models/Class');
const Attendance = require('../models/Attendance');

// Get teacher dashboard data
const getTeacherDashboard = async (req, res) => {
    try {
        const teacherId = req.user.userId;
        const teacher = await User.findById(teacherId);
        
        if (!teacher) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Allow admin to fetch all active classes (useful for testing)
        if (teacher.role === 'admin') {
            const classes = await Class.find({ isActive: true });
            return res.status(200).json({ success: true, data: { classes } });
        }

        if (teacher.role !== 'teacher') {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Teacher privileges required.'
            });
        }

        // Calculate teacher statistics from actual database
        let totalStudents = 0;
        let teacherClass = null;

        // Find the teacher's assigned class
        const teacherIndexNo = teacher.indexNo;
        if (teacherIndexNo) {
            teacherClass = await Class.findOne({
                teacherIndexNo: teacherIndexNo,
                isActive: true
            });
        }

        // Count students in teacher's class
        if (teacherClass) {
            totalStudents = await User.countDocuments({
                role: 'student',
                isActive: true,
                'profile.class': teacherClass.name
            });
        }

        const filter = {classId:teacherClass?._id,isActive:true};
        const [activeAssignments,pendingGrades,recentActivities] = teacherClass ? await Promise.all([
            require('../models/Lesson').countDocuments(filter),
            require('../models/Submission').countDocuments({...filter,grade:null}),
            require('../models/Lesson').find(filter).select('title createdAt').sort({createdAt:-1}).limit(5).lean()
        ]) : [0,0,[]];

        res.status(200).json({
            success: true,
            data: {
                stats: {
                    totalClasses: teacherClass ? 1 : 0,
                    totalStudents,
                    activeAssignments,
                    pendingGrades
                },
                recentActivities,
                teacher: teacher.getPublicProfile()
            }
        });

    } catch (error) {
        console.error('Get teacher dashboard error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Get teacher profile
const getTeacherProfile = async (req, res) => {
    try {

        const teacherId = req.user.userId;

        const teacher = await User.findById(teacherId);

        if (!teacher) {

            return res.status(404).json({
                success: false,
                message: 'Teacher not found'
            });
        }
        
        if (teacher.role !== 'teacher') {

            return res.status(403).json({
                success: false,
                message: 'Access denied. Teacher privileges required.'
            });
        }

        const assigned = await Class.findOne({teacherIndexNo:teacher.indexNo, isActive:true})
            .select('_id classId name').lean();
        const classMongoId = assigned?._id || null;
        const foundClassId = assigned?.classId || null;
        const profile = teacher.getPublicProfile();
        if (assigned) profile.profile = {...profile.profile, class:assigned.name, classId:foundClassId};

        // Add classMongoId and foundClassId to the response for API calls
        profile.classMongoId = classMongoId;
        profile.foundClassId = foundClassId;

        res.status(200).json({
            success: true,
            data: {
                teacher: profile,
                classMongoId: classMongoId,
                foundClassId: foundClassId
            }
        });

    } catch (error) {
        console.error('Get teacher profile error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Update teacher profile
const updateTeacherProfile = async (req, res) => {
    try {

        const teacherId = req.user.userId;
        const { 
            firstName, 
            lastName, 
            fullName,
            initialWithName,
            email, 
            dateOfBirth, 
            phoneNumber, 
            gender,
            address,
            subject,
            experience,
            university,
            degree,
            startDate,
            endDate,
            workPlace,
            specialNotes,
            profilePhoto
        } = req.body;

        const teacher = await User.findById(teacherId);

        if (!teacher) {

            return res.status(404).json({
                success: false,
                message: 'Teacher not found'
            });
        }
        
        if (teacher.role !== 'teacher') {

            return res.status(403).json({
                success: false,
                message: 'Access denied. Teacher privileges required.'
            });
        }

        // Update basic fields
        if (firstName !== undefined) teacher.firstName = firstName;
        if (lastName !== undefined) teacher.lastName = lastName;
        if (fullName !== undefined) {

            teacher.fullName = fullName;
        }
        if (email !== undefined) teacher.email = email;
        if (dateOfBirth) teacher.dateOfBirth = new Date(dateOfBirth);
        
        // Initialize profile object if it doesn't exist
        if (!teacher.profile) {
            teacher.profile = {};
        }
        
        // Update profile fields (same structure as admin creates)
        if (initialWithName !== undefined) teacher.profile.initialWithName = initialWithName;
        if (phoneNumber !== undefined) teacher.profile.phoneNumber = phoneNumber;
        if (gender !== undefined) teacher.profile.gender = gender;
        if (address !== undefined) teacher.profile.address = address;
        if (subject !== undefined) teacher.profile.subject = subject;
        if (experience !== undefined) teacher.profile.experience = experience;
        if (university !== undefined) teacher.profile.university = university;
        if (degree !== undefined) teacher.profile.degree = degree;
        if (workPlace !== undefined) teacher.profile.workPlace = workPlace;
        if (specialNotes !== undefined) teacher.profile.specialNotes = specialNotes;
        
        // Handle profile photo upload
        if (profilePhoto !== undefined && profilePhoto.trim() !== '') {
            teacher.profile.avatar = profilePhoto;
            teacher.profilePicture = profilePhoto; // Also update the top-level field

        }
        
        // Handle dates properly
        if (startDate) teacher.profile.startDate = new Date(startDate);
        if (endDate) teacher.profile.endDate = new Date(endDate);
        
        // Also update direct fields for backward compatibility
        if (phoneNumber !== undefined) teacher.phoneNumber = phoneNumber;
        if (gender !== undefined) teacher.gender = gender;
        if (address !== undefined) teacher.address = address;

        await teacher.save();

        res.status(200).json({
            success: true,
            message: 'Profile updated successfully',
            data: {
                teacher: teacher.getPublicProfile()
            }
        });

    } catch (error) {
        console.error('Update teacher profile error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Get teacher classes
const getTeacherClasses = async (req, res) => {
    try {
        const teacherId = req.user.userId;
        const teacher = await User.findById(teacherId);
        
        if (!teacher) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Admins can list all active classes
        if (teacher.role === 'admin') {
            const classes = await Class.find({ isActive: true });
            return res.status(200).json({
                success: true,
                data: { classes }
            });
        }

        if (teacher.role !== 'teacher') {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Teacher privileges required.'
            });
        }

        // Get all active classes
        const teacherClasses = await Class.find({isActive:true,teacherIndexNo:teacher.indexNo}).lean();
        res.status(200).json({
            success: true,
            data: {
                classes: teacherClasses
            }
        });

    } catch (error) {
        console.error('Get teacher classes error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Get teacher students
const getTeacherStudents = async (req, res) => {
    try {
        const teacherId = req.user.userId;
        const teacher = await User.findById(teacherId);
        
        if (!teacher || teacher.role !== 'teacher') {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Teacher privileges required.'
            });
        }

        // Get teacher's assigned class using their index number
        const teacherIndexNo = teacher.indexNo;
        const teacherClass = await Class.findOne({
            teacherIndexNo: teacherIndexNo,
            isActive: true
        });

        if (!teacherClass) {
            return res.status(200).json({
                success: true,
                data: {
                    students: [],
                    className: null,
                    attendance: {
                        totalStudents: 0,
                        totalGirls: 0,
                        totalBoys: 0,
                        presentToday: 0,
                        presentGirlsToday: 0,
                        presentBoysToday: 0
                    },
                    message: 'No class assigned to this teacher'
                }
            });
        }

        // Get all students in the teacher's class with gender info
        const students = await User.find({
            role: 'student',
            isActive: true,
            'profile.class': teacherClass.name
        }).select('firstName lastName indexNo profile.class profile.classId profile.gender');

        // Get today's attendance for all students in the class
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        const todayAttendance = await Attendance.find({
            class: teacherClass._id,
            date: { $gte: today, $lt: tomorrow },
            status: 'present'
        }).select('student');

        const presentStudentIds = new Set(todayAttendance.map(a => a.student.toString()));

        // Calculate statistics
        let totalGirls = 0;
        let totalBoys = 0;
        let presentGirlsToday = 0;
        let presentBoysToday = 0;

        // Format the response
        const formattedStudents = students.map(student => {
            const gender = student.profile?.gender || 'other';
            const isPresent = presentStudentIds.has(student._id.toString());

            // Count totals by gender
            if (gender === 'female') {
                totalGirls++;
                if (isPresent) presentGirlsToday++;
            } else if (gender === 'male') {
                totalBoys++;
                if (isPresent) presentBoysToday++;
            }

            return {
                id: student._id,
                name: `${student.firstName} ${student.lastName}`,
                indexNo: student.indexNo,
                class: student.profile?.class || teacherClass.name,
                classId: student.profile?.classId || teacherClass.classId,
                gender: gender,
                presentToday: isPresent
            };
        });

        const presentToday = presentStudentIds.size;

        res.status(200).json({
            success: true,
            data: {
                students: formattedStudents,
                className: teacherClass.name,
                classId: teacherClass.classId,
                attendance: {
                    totalStudents: formattedStudents.length,
                    totalGirls: totalGirls,
                    totalBoys: totalBoys,
                    presentToday: presentToday,
                    presentGirlsToday: presentGirlsToday,
                    presentBoysToday: presentBoysToday
                }
            }
        });

    } catch (error) {
        console.error('Get teacher students error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Get teacher assignments
const getTeacherAssignments = require('./lmsController').listLessons;
const createAssignment = require('./lmsController').createLesson;

module.exports = {
    getTeacherDashboard,
    getTeacherProfile,
    updateTeacherProfile,
    getTeacherClasses,
    getTeacherStudents,
    getTeacherAssignments,
    createAssignment
};