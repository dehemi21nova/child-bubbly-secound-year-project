const User = require('../models/User');
const Class = require('../models/Class');

// Get student dashboard data
const getStudentDashboard = async (req, res) => {
    try {
        const studentId = req.user.userId;
        const student = await User.findById(studentId);
        
        if (!student || student.role !== 'student') {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Student privileges required.'
            });
        }

        const [assignments,grades,attendance] = await Promise.all([
            getWork(student), getMarks(studentId), getAttendance(studentId)
        ]);
        const pendingAssignments = assignments.filter(a=>!a.submitted).length;
        const averageGrade = grades.overallAverage;
        const attendanceRate = attendance.attendanceRate;
        const totalSubjects = null; // Lessons have no subject field.
        const recentActivities = assignments.slice(0,5);

        res.status(200).json({
            success: true,
            data: {
                stats: {
                    totalSubjects,
                    pendingAssignments,
                    averageGrade,
                    attendanceRate
                },
                recentActivities,
                student: student.getPublicProfile()
            }
        });

    } catch (error) {
        console.error('Get student dashboard error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Get student profile
const getStudentProfile = async (req, res) => {
    try {
        const studentId = req.user.userId;
        const student = await User.findById(studentId);
        
        if (!student || student.role !== 'student') {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Student privileges required.'
            });
        }

        res.status(200).json({
            success: true,
            data: {
                student: student.getPublicProfile()
            }
        });

    } catch (error) {
        console.error('Get student profile error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Update student profile
const updateStudentProfile = async (req, res) => {
    try {
        const studentId = req.user.userId;
        const { 
            firstName, 
            lastName, 
            fullName,
            email, 
            dateOfBirth, 
            profile, 
            parentDetails 
        } = req.body;
        
        const student = await User.findById(studentId);
        
        if (!student || student.role !== 'student') {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Student privileges required.'
            });
        }

        // Update basic information
        if (firstName !== undefined) student.firstName = firstName;
        if (lastName !== undefined) student.lastName = lastName;
        if (fullName !== undefined) {

            student.fullName = fullName;
        }
        if (email !== undefined) student.email = email;
        if (dateOfBirth) student.dateOfBirth = new Date(dateOfBirth);

        // Update profile information
        if (profile) {
            if (!student.profile) student.profile = {};
            
            if (profile.avatar !== undefined) student.profile.avatar = profile.avatar;
            if (profile.gender !== undefined) student.profile.gender = profile.gender;
            if (profile.nickname !== undefined) student.profile.nickname = profile.nickname;
            if (profile.phoneNumber !== undefined) student.profile.phoneNumber = profile.phoneNumber;
            if (profile.grade !== undefined) student.profile.grade = profile.grade;
            if (profile.school !== undefined) student.profile.school = profile.school;
            if (profile.interests !== undefined) student.profile.interests = profile.interests;
            if (profile.bloodGroup !== undefined) student.profile.bloodGroup = profile.bloodGroup;
            if (profile.initials !== undefined) student.profile.initials = profile.initials;
            if (profile.specialNotes !== undefined) student.profile.specialNotes = profile.specialNotes;
            if (profile.height !== undefined) student.profile.height = profile.height;
            if (profile.weight !== undefined) student.profile.weight = profile.weight;
        }

        // Update parent details
        if (parentDetails) {
            if (!student.parentDetails) student.parentDetails = {};
            
            // Update mother's details
            if (parentDetails.mother) {
                if (!student.parentDetails.mother) student.parentDetails.mother = {};
                
                if (parentDetails.mother.fullName !== undefined) 
                    student.parentDetails.mother.fullName = parentDetails.mother.fullName;
                if (parentDetails.mother.initials !== undefined) 
                    student.parentDetails.mother.initials = parentDetails.mother.initials;
                if (parentDetails.mother.address !== undefined) 
                    student.parentDetails.mother.address = parentDetails.mother.address;
                if (parentDetails.mother.email !== undefined) 
                    student.parentDetails.mother.email = parentDetails.mother.email;
                if (parentDetails.mother.phone !== undefined) 
                    student.parentDetails.mother.phone = parentDetails.mother.phone;
                if (parentDetails.mother.workPlace !== undefined) 
                    student.parentDetails.mother.workPlace = parentDetails.mother.workPlace;
            }

            // Update father's details
            if (parentDetails.father) {
                if (!student.parentDetails.father) student.parentDetails.father = {};
                
                if (parentDetails.father.fullName !== undefined) 
                    student.parentDetails.father.fullName = parentDetails.father.fullName;
                if (parentDetails.father.initials !== undefined) 
                    student.parentDetails.father.initials = parentDetails.father.initials;
                if (parentDetails.father.address !== undefined) 
                    student.parentDetails.father.address = parentDetails.father.address;
                if (parentDetails.father.email !== undefined) 
                    student.parentDetails.father.email = parentDetails.father.email;
                if (parentDetails.father.phone !== undefined) 
                    student.parentDetails.father.phone = parentDetails.father.phone;
                if (parentDetails.father.workPlace !== undefined) 
                    student.parentDetails.father.workPlace = parentDetails.father.workPlace;
            }
        }

        await student.save();

        res.status(200).json({
            success: true,
            message: 'Profile updated successfully',
            data: {
                student: student.getPublicProfile()
            }
        });

    } catch (error) {
        console.error('Update student profile error:', error);
        
        // Handle validation errors
        if (error.name === 'ValidationError') {
            const validationErrors = Object.values(error.errors).map(err => err.message);
            return res.status(400).json({
                success: false,
                message: 'Validation error',
                errors: validationErrors
            });
        }

        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

const Submission = require('../models/Submission');
const Lesson = require('../models/Lesson');
const Attendance = require('../models/Attendance');

async function getWork(student) {
    if (!student.profile?.class) return [];
    const group = await Class.findOne({name:student.profile.class,isActive:true}).select('_id').lean();
    if (!group) return [];
    const filter = {classId:group._id,isActive:true};
    const [lessons, ids] = await Promise.all([
        Lesson.find(filter).select('-pdf.data').sort({createdAt:-1}).lean(),
        Submission.distinct('lessonId',{...filter,studentId:student._id})
    ]);
    const submitted = new Set(ids.map(String));
    return lessons.map(item=>({...item,submitted:submitted.has(String(item._id))}));
}

async function getMarks(studentId) {
    const grades = await Submission.find({studentId,isActive:true,grade:{$type:'number'}})
        .select('lessonId grade feedback gradedAt').populate('lessonId','title').lean();
    const mean = grades.reduce((sum,item)=>sum+item.grade,0)/grades.length;
    return {grades,overallAverage:grades.length ? Number(mean.toFixed(1)) : null};
}

async function getAttendance(studentId) {
    const records = await Attendance.find({student:studentId,status:{$ne:null}})
        .select('date status notes').sort({date:-1}).lean();
    const count = status=>records.filter(row=>row.status===status).length;
    const present=count('present'), late=count('late'), absent=count('absent');
    const days=present+late+absent;
    return {totalDays:records.length,present,late,absent,excused:count('excused'),
        attendanceRate:days ? Math.round(100*(present+late)/days) : null,records};
}

function report(load) {
    return async (req,res,next) => {
        try { res.json({success:true,data:await load(req.user.userId)}); }
        catch(err) { next(err); }
    };
}
const getStudentGrades = report(getMarks);
const getStudentAssignments = report(async id=>({assignments:await getWork(await User.findById(id))}));
const getStudentAttendance = report(async id=>({attendance:await getAttendance(id)}));

module.exports = {
    getStudentDashboard,
    getStudentProfile,
    updateStudentProfile,
    getStudentGrades,
    getStudentAssignments,
    getStudentAttendance
};