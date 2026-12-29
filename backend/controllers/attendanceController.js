const mongoose = require('mongoose');
const Attendance = require('../models/Attendance');
const User = require('../models/User');
const Class = require('../models/Class');

function applyDateFilter(match, { period, startDate, endDate }) {
    // Date range handling
    if (period) {
        const now = new Date();
        let start, end;

        switch (period) {
            case 'today': {
                start = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
                end = new Date(start);
                end.setUTCDate(start.getUTCDate() + 1);
                break;
            }
            case 'current-week': {
                const day = now.getUTCDay();
                const diff = now.getUTCDate() - day;
                start = new Date(Date.UTC(now.getFullYear(), now.getMonth(), diff));
                end = new Date(start);
                end.setUTCDate(start.getUTCDate() + 7);
                break;
            }
            case 'current-month': {
                start = new Date(Date.UTC(now.getFullYear(), now.getMonth(), 1));
                end = new Date(Date.UTC(now.getFullYear(), now.getMonth() + 1, 1));
                break;
            }
            case 'last-month': {
                start = new Date(Date.UTC(now.getFullYear(), now.getMonth() - 1, 1));
                end = new Date(Date.UTC(now.getFullYear(), now.getMonth(), 1));
                break;
            }
            case 'current-year': {
                start = new Date(Date.UTC(now.getFullYear(), 0, 1));
                end = new Date(Date.UTC(now.getFullYear() + 1, 0, 1));
                break;
            }
            default:
                break;
        }

        if (start && end) {
            match.date = { $gte: start, $lt: end };
        }
    } else if (startDate && endDate) {
        // Use explicit date range if provided
        const start = new Date(startDate + 'T00:00:00.000Z');
        const end = new Date(endDate + 'T23:59:59.999Z');
        match.date = { $gte: start, $lte: end };
    } else if (startDate) {
        // Single date
        const start = new Date(startDate + 'T00:00:00.000Z');
        const end = new Date(start);
        end.setUTCDate(start.getUTCDate() + 1);
        match.date = { $gte: start, $lt: end };
    }
}

function attendanceDay(date) {
    const now = new Date();
    const startOfDay = date ? new Date(date + 'T00:00:00.000Z')
        : new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
    const endOfDay = new Date(startOfDay);
    endOfDay.setUTCDate(startOfDay.getUTCDate() + 1);
    return {startOfDay, endOfDay};
}

async function saveRoster(rows, classId, date, confirmedBy) {
    const {startOfDay, endOfDay} = attendanceDay(date);
    const confirmedAt = new Date();
    // Bulk updates bypass save hooks. The caller checks membership and allowed statuses first.
    const operations = rows.map(({studentId, status}) => ({
        updateOne: {
            filter: {student:studentId, class:classId, date:{$gte:startOfDay, $lt:endOfDay}},
            update: {
                $set: {status:status || null, markedByTeacher:true, confirmedBy, confirmedAt},
                $setOnInsert: {date:startOfDay, markedByStudent:false, notes:''}
            },
            upsert: true
        }
    }));
    const result = await Attendance.bulkWrite(operations);
    return {createdCount: result.upsertedCount, updatedCount: result.matchedCount};
}

function belongsToClass(student, group) {
    if (!student || student.role !== 'student') return false;
    return student.profile?.classId
        ? student.profile.classId === group.classId
        : student.profile?.class === group.name;
}

// Mark attendance by student
const markAttendance = async (req, res) => {
    try {
        const { status, notes = '', studentId } = req.body;

        if (req.user.role !== 'student' || studentId !== req.user.userId)
            return res.status(403).json({message:'Use your own student account'});
        if (!['present','absent','late','excused'].includes(status))
            return res.status(400).json({message:'Invalid attendance status'});
        if (!studentId) {
            return res.status(400).json({ message: 'studentId is required' });
        }

        if (!status) {
            return res.status(400).json({ message: 'Attendance status is required' });
        }

        const student = await User.findById(studentId);
        if (!student) {
            return res.status(404).json({ message: 'Student not found' });
        }

        // Find the class the student belongs to using profile.class and Class.name
        const className = student.profile?.class;
        if (!className) {
            return res.status(400).json({ message: 'Student is not assigned to any class' });
        }

        const studentClass = await Class.findOne({ name: className });
        if (!studentClass) {
            return res.status(400).json({ message: 'Class not found for student' });
        }

        const {startOfDay, endOfDay} = attendanceDay();

        // Check if attendance already marked for today
        let attendance = await Attendance.findOne({
            student: student._id,
            class: studentClass._id,
            date: {
                $gte: startOfDay,
                $lt: endOfDay
            }
        });

        if (attendance && (attendance.markedByStudent || attendance.markedByTeacher || attendance.confirmedBy)) {
            return res.status(400).json({ message: 'Attendance already marked for today' });
        }

        if (!attendance) {
            attendance = new Attendance({
                student: student._id,
                class: studentClass._id,
                date: startOfDay,
                status,
                notes,
                markedByStudent: true
            });
        } else {
            attendance.status = status;
            attendance.notes = notes;
            attendance.markedByStudent = true;
        }

        await attendance.save();
        res.status(200).json({ message: 'Attendance marked successfully', attendance });
    } catch (error) {
        console.error('Error marking attendance:', error);
        res.status(500).json({ message: 'Error marking attendance', error: error.message });
    }
};

// Upsert attendance (create or update) for a given student/class/date by teacher
const upsertAttendance = async (req, res) => {
    try {
        const { classId, studentId, date, status, notes = '' } = req.body;

        if (!classId || !studentId) {
            return res.status(400).json({ message: 'classId and studentId are required' });
        }

        // Validate status is in allowed enum values
        const validStatuses = ['present', 'absent', 'late', 'excused', null];
        if (status !== null && status !== undefined && !validStatuses.includes(status)) {
            return res.status(400).json({ message: `Invalid status. Must be one of: ${validStatuses.join(', ')}` });
        }

        // Validate class and student exist
        const [cls, student] = await Promise.all([
            Class.findById(classId).lean(),
            User.findById(studentId).lean()
        ]);
        if (!cls) return res.status(404).json({ message: 'Class not found' });
        if (!student) return res.status(404).json({ message: 'Student not found' });

        if (!belongsToClass(student, cls)) return res.status(403).json({message:'Student outside class'});
        const confirmedById = req.user.userId;

        const {startOfDay, endOfDay} = attendanceDay(date);

        // Find existing attendance for that day
        let attendance = await Attendance.findOne({
            student: studentId,
            class: classId,
            date: { $gte: startOfDay, $lt: endOfDay }
        });

        if (!attendance) {
            attendance = new Attendance({
                student: studentId,
                class: classId,
                date: startOfDay,
                status: status || null,
                notes: notes || '',
                markedByTeacher: true,
                confirmedBy: confirmedById,
                confirmedAt: new Date()
            });
        } else {
            attendance.status = status || null;
            attendance.notes = notes || '';
            attendance.markedByTeacher = true;
            attendance.confirmedBy = confirmedById;
            attendance.confirmedAt = new Date();
        }

        await attendance.save();

        const populated = await Attendance.findById(attendance._id)
            .populate('student', 'firstName lastName fullName email indexNo profile.initials')
            .populate('confirmedBy', 'name')
            .lean();

        return res.status(200).json({ message: 'Attendance upserted successfully', attendance: populated });
    } catch (error) {
        console.error('Error upserting attendance:', error);
        console.error('Error details:', {
            message: error.message,
            code: error.code,
            keyPattern: error.keyPattern
        });
        res.status(500).json({ 
            message: 'Error upserting attendance', 
            error: error.message,
            ...(error.code === 11000 && { hint: 'Duplicate attendance record for this student on this date' })
        });
    }
};

// Update attendance by ID (status, notes)
const updateAttendanceById = async (req, res) => {
    try {
        const { attendanceId } = req.params;
        const { status, notes } = req.body;

        const attendance = await Attendance.findOne({
            _id: attendanceId,
            ...(req.teacherClass && { class: req.teacherClass._id })
        });
        if (!attendance) {
            return res.status(404).json({ message: 'Attendance record not found' });
        }

        if (status) attendance.status = status;
        if (typeof notes === 'string') attendance.notes = notes;

        // Mark as updated by teacher/admin if available
        if (req.user) {
            const confirmer = req.user.userId || req.user.id;
            if (confirmer) attendance.confirmedBy = confirmer;
            attendance.markedByTeacher = true;
            attendance.confirmedAt = new Date();
        }

        await attendance.save();

        // return the updated doc with minimal populate for UI
        const updated = await Attendance.findById(attendance._id)
            .populate('student', 'firstName lastName fullName email indexNo profile.initials')
            .populate('confirmedBy', 'name')
            .lean();

        res.status(200).json({ message: 'Attendance updated successfully', attendance: updated });
    } catch (error) {
        console.error('Error updating attendance by id:', error);
        res.status(500).json({ message: 'Error updating attendance', error: error.message });
    }
};

// Get student's attendance
const getStudentAttendance = async (req, res) => {
    try {
        const { studentId } = req.params;
        const { startDate, endDate } = req.query;
        
        const query = { student: studentId };
        if (req.user.role === 'student' && studentId !== req.user.userId)
            return res.status(403).json({message:'Access denied'});
        if (req.user.role === 'teacher') {
            const group = await Class.findOne({teacherIndexNo:req.user.indexNo,isActive:true});
            if (!group) return res.status(403).json({message:'No assigned class'});
            query.class = group._id;
        }
        
        if (startDate && endDate) {
            query.date = {
                $gte: new Date(startDate),
                $lte: new Date(endDate)
            };
        }

        const attendance = await Attendance.find(query)
            .sort({ date: -1 })
            .populate('class', 'name')
            .populate('confirmedBy', 'name');

        res.status(200).json(attendance);
    } catch (error) {
        console.error('Error fetching attendance:', error);
        res.status(500).json({ message: 'Error fetching attendance', error: error.message });
    }
};

// Get class attendance for teacher
const getClassAttendance = async (req, res) => {
  try {

    const { classId } = req.params;
    const { date } = req.query;

    // 1. First, get the class to verify it exists
    const classDoc = await Class.findById(classId).lean();
    if (!classDoc) {
      return res.status(404).json({ message: 'Class not found' });
    }

    // 2. Get all students in this class by matching classId in profile.classId
    const students = await User.find({
      role: 'student',
      'profile.classId': classDoc.classId
    })
      .select('firstName lastName fullName email indexNo profile.initials profile.classId')
      .lean();

    const {startOfDay, endOfDay} = attendanceDay(date);

    // 4. Find all attendance records for this class and date range
    const attendanceRecords = await Attendance.find({
      class: classId,
      date: { $gte: startOfDay, $lt: endOfDay }
    })
      .populate('confirmedBy', 'name')
      .lean();

    const byStudent = new Map(attendanceRecords.map(record => [String(record.student), record]));
    const finalList = students.map(student => {
      const attendance = byStudent.get(String(student._id));

      const full = (student.fullName || '').trim();
      const first = (student.firstName || '').trim();
      const last = (student.lastName || '').trim();
      const computedName = full || `${first} ${last}`.trim() || student.email || 'Unknown Student';
      const computedId = student.indexNo || student.email;

      if (attendance) {
        return {
          _id: attendance._id,
          class: attendance.class,
          date: attendance.date,
          status: attendance.status,
          notes: attendance.notes || '',
          markedByStudent: attendance.markedByStudent || false,
          confirmedBy: attendance.confirmedBy || null,
          createdAt: attendance.createdAt,
          updatedAt: attendance.updatedAt,
          student: {
            _id: student._id,
            firstName: student.firstName,
            lastName: student.lastName,
            fullName: student.fullName,
            email: student.email,
            indexNo: student.indexNo,
            profile: student.profile,
            name: computedName,
            studentId: computedId
          }
        };
      } else {
        return {
          _id: null,
          class: classId,
          student: {
            _id: student._id,
            firstName: student.firstName,
            lastName: student.lastName,
            fullName: student.fullName,
            email: student.email,
            indexNo: student.indexNo,
            profile: student.profile,
            name: computedName,
            studentId: computedId
          },
          date: startOfDay,
          status: null,
          notes: '',
          markedByStudent: false
        };
      }
    });

    res.status(200).json(finalList);

  } catch (error) {
    console.error('Error fetching class attendance:', error);
    res.status(500).json({
      message: 'Error fetching class attendance',
      error: error.message
    });
  }
};
// Confirm attendance by teacher
const confirmAttendance = async (req, res) => {
    try {
        const { attendanceId } = req.params;
        const { status = 'present', notes = '' } = req.body;
        
        const attendance = await Attendance.findOne({
            _id: attendanceId,
            ...(req.teacherClass && { class: req.teacherClass._id })
        });
            
        if (!attendance) {
            return res.status(404).json({ message: 'Attendance record not found' });
        }

        attendance.status = status;
        attendance.notes = notes;
        attendance.markedByTeacher = true;
        attendance.confirmedBy = req.user.id;
        attendance.confirmedAt = new Date();

        await attendance.save();
        
        res.status(200).json({ message: 'Attendance confirmed successfully', attendance });
    } catch (error) {
        console.error('Error confirming attendance:', error);
        res.status(500).json({ message: 'Error confirming attendance', error: error.message });
    }
};

// Get attendance summary for admin
const getAttendanceSummary = async (req, res) => {
    try {
        const { startDate, endDate, classId } = req.query;
        
        const match = req.teacherClass ? {class:req.teacherClass._id} : {};
        
        if (startDate && endDate) {
            match.date = {
                $gte: new Date(startDate),
                $lte: new Date(endDate)
            };
        }
        
        if (classId) {
            match.class = new mongoose.Types.ObjectId(classId);
        }

        if (req.user.role === 'student') match.student = req.user._id;
        const summary = await Attendance.aggregate([
            { $match: match },
            {
                $group: {
                    _id: {
                        student: '$student',
                        status: '$status'
                    },
                    count: { $sum: 1 }
                }
            },
            {
                $group: {
                    _id: '$_id.student',
                    attendance: {
                        $push: {
                            status: '$_id.status',
                            count: '$count'
                        }
                    },
                    total: { $sum: '$count' }
                }
            },
            {
                $lookup: {
                    from: 'users',
                    localField: '_id',
                    foreignField: '_id',
                    as: 'studentInfo'
                }
            },
            { $unwind: '$studentInfo' },
            {
                $project: {
                    _id: 0,
                    student: {
                        _id: '$_id',
                        name: 1,
                        email: 1,
                        class: 1
                    },
                    attendance: 1,
                    total: 1
                }
            }
        ]);

        res.status(200).json(summary);
    } catch (error) {
        console.error('Error fetching attendance summary:', error);
        res.status(500).json({ message: 'Error fetching attendance summary', error: error.message });
    }
};

// Mark all students in a class as present for a given date
const markAllPresent = async (req, res) => {
    try {
        const { classId, date } = req.body;

        if (!classId) {
            return res.status(400).json({ message: 'classId is required' });
        }

        // Validate class exists
        const classDoc = await Class.findById(classId).lean();
        if (!classDoc) {
            return res.status(404).json({ message: 'Class not found' });
        }

        // Get all students in this class by matching classId
        const students = await User.find({
            role: 'student',
            'profile.classId': classDoc.classId
        }).select('_id').lean();

        if (students.length === 0) {
            return res.status(400).json({ message: 'No students found in this class' });
        }

        const rows = students.map(student => ({studentId:student._id, status:'present'}));
        const {createdCount, updatedCount} = await saveRoster(rows, classId, date, req.user.userId);

        res.status(200).json({ 
            message: `Successfully marked ${students.length} students as present (${createdCount} created, ${updatedCount} updated)`,
            total: students.length,
            created: createdCount,
            updated: updatedCount
        });
    } catch (error) {
        console.error('Error marking all present:', error);
        res.status(500).json({ message: 'Error marking all students present', error: error.message });
    }
};

// Save multiple attendance records at once
const saveMultipleAttendance = async (req, res) => {
    try {
        const { attendances, classId, date } = req.body;

        if (!attendances || !Array.isArray(attendances) || attendances.length === 0) {
            return res.status(400).json({ message: 'attendances array is required' });
        }

        if (!classId) {
            return res.status(400).json({ message: 'classId is required' });
        }

        // Validate class exists
        const classDoc = await Class.findById(classId).lean();
        if (!classDoc) {
            return res.status(404).json({ message: 'Class not found' });
        }

        const ids = [...new Set(attendances.map(row => row?.studentId))];
        if (!ids.every(id => typeof id === 'string' && mongoose.isObjectIdOrHexString(id))) {
            return res.status(400).json({message:'Invalid student ID'});
        }
        const students = await User.find({_id:{$in:ids}}).select('role profile.classId profile.class').lean();
        if (students.length !== ids.length || !students.every(student => belongsToClass(student, classDoc))) {
            return res.status(403).json({message:'Student outside class'});
        }

        const allowed = ['present','absent','late','excused',null,'',undefined];
        if (!attendances.every(row => allowed.includes(row.status))) {
            return res.status(400).json({message:'Invalid status'});
        }
        const {createdCount, updatedCount} = await saveRoster(attendances, classId, date, req.user.userId);

        res.status(200).json({ 
            message: `Successfully saved ${attendances.length} attendance records (${createdCount} created, ${updatedCount} updated)`,
            total: attendances.length,
            created: createdCount,
            updated: updatedCount
        });
    } catch (error) {
        console.error('Error saving multiple attendance:', error);
        res.status(500).json({ message: 'Error saving attendance records', error: error.message });
    }
};

// Get attendance with advanced filtering (class, date, period, student)
const getAttendanceWithFilters = async (req, res) => {
    try {
        const { classId, studentId, startDate, endDate, period, status } = req.query;

        const match = req.teacherClass ? {class:req.teacherClass._id} : {};

        // Add class filter
        if (classId) {
            match.class = classId;
        }

        // Add student filter
        if (studentId) {
            match.student = studentId;
        }

        // Add status filter
        if (status) {
            match.status = status;
        }

        applyDateFilter(match, req.query);

        const records = await Attendance.find(match)
            .populate('student', 'firstName lastName fullName email indexNo profile')
            .populate('class', 'name classId')
            .populate('confirmedBy', 'name')
            .sort({ date: -1, 'student.firstName': 1 })
            .lean();

        res.status(200).json({ success: true, data: records, count: records.length });
    } catch (error) {
        console.error('Error fetching attendance with filters:', error);
        res.status(500).json({ message: 'Error fetching attendance', error: error.message });
    }
};

// Get attendance summary with statistics (class, date, period, student)
const getAttendanceSummaryWithFilters = async (req, res) => {
    try {
        const { classId, studentId, startDate, endDate, period } = req.query;

        const match = req.teacherClass ? {class:req.teacherClass._id} : {};

        // Add class filter
        if (classId) {
            match.class = new mongoose.Types.ObjectId(classId);

        }

        // Add student filter
        if (studentId) {
            match.student = new mongoose.Types.ObjectId(studentId);

        }

        applyDateFilter(match, req.query);

        // Aggregate attendance data
        const summary = await Attendance.aggregate([
            { $match: match },
            {
                $facet: {
                    byStudent: [
                        {
                            $group: {
                                _id: '$student',
                                present: {
                                    $sum: {
                                        $cond: [{ $eq: ['$status', 'present'] }, 1, 0]
                                    }
                                },
                                absent: {
                                    $sum: {
                                        $cond: [{ $eq: ['$status', 'absent'] }, 1, 0]
                                    }
                                },
                                late: {
                                    $sum: {
                                        $cond: [{ $eq: ['$status', 'late'] }, 1, 0]
                                    }
                                },
                                excused: {
                                    $sum: {
                                        $cond: [{ $eq: ['$status', 'excused'] }, 1, 0]
                                    }
                                },
                                total: { $sum: 1 }
                            }
                        },
                        {
                            $lookup: {
                                from: 'users',
                                localField: '_id',
                                foreignField: '_id',
                                as: 'studentInfo'
                            }
                        },
                        { $unwind: '$studentInfo' },
                        {
                            $project: {
                                studentId: '$_id',
                                studentName: { $concat: ['$studentInfo.firstName', ' ', '$studentInfo.lastName'] },
                                email: '$studentInfo.email',
                                indexNo: '$studentInfo.indexNo',
                                presentCount: '$present',
                                absentCount: '$absent',
                                lateCount: '$late',
                                excusedCount: '$excused',
                                totalRecords: '$total',
                                attendanceRate: {
                                    $round: [
                                        {
                                            $multiply: [
                                                { $divide: ['$present', '$total'] },
                                                100
                                            ]
                                        },
                                        2
                                    ]
                                }
                            }
                        },
                        { $sort: { studentName: 1 } }
                    ],
                    overallStats: [
                        {
                            $group: {
                                _id: null,
                                totalPresent: {
                                    $sum: {
                                        $cond: [{ $eq: ['$status', 'present'] }, 1, 0]
                                    }
                                },
                                totalAbsent: {
                                    $sum: {
                                        $cond: [{ $eq: ['$status', 'absent'] }, 1, 0]
                                    }
                                },
                                totalLate: {
                                    $sum: {
                                        $cond: [{ $eq: ['$status', 'late'] }, 1, 0]
                                    }
                                },
                                totalExcused: {
                                    $sum: {
                                        $cond: [{ $eq: ['$status', 'excused'] }, 1, 0]
                                    }
                                },
                                totalRecords: { $sum: 1 }
                            }
                        },
                        {
                            $project: {
                                _id: 0,
                                totalPresent: 1,
                                totalAbsent: 1,
                                totalLate: 1,
                                totalExcused: 1,
                                totalRecords: 1,
                                overallRate: {
                                    $round: [
                                        {
                                            $multiply: [
                                                { $divide: ['$totalPresent', '$totalRecords'] },
                                                100
                                            ]
                                        },
                                        2
                                    ]
                                }
                            }
                        }
                    ]
                }
            }
        ]);

        const studentSummary = summary[0]?.byStudent || [];
        const overallStats = summary[0]?.overallStats[0] || {
            totalPresent: 0,
            totalAbsent: 0,
            totalLate: 0,
            totalExcused: 0,
            totalRecords: 0,
            overallRate: 0
        };

        // If a single studentId is filtered, include it in the response for easy access
        let individualStudent = null;
        if (studentId && studentSummary.length > 0) {
            individualStudent = studentSummary[0];

        }

        res.status(200).json({
            success: true,
            data: {
                studentSummary,
                overallStats,
                individual: individualStudent,
                filters: { classId, studentId, startDate, endDate, period }
            }
        });
    } catch (error) {
        console.error('❌ Error fetching attendance summary with filters:', error);
        res.status(500).json({ 
            success: false,
            message: 'Error fetching attendance summary', 
            error: error.message 
        });
    }
};

module.exports = {
    markAttendance: markAttendance,
    getStudentAttendance: getStudentAttendance,
    getClassAttendance: getClassAttendance,
    confirmAttendance: confirmAttendance,
    updateAttendanceById: updateAttendanceById,
    upsertAttendance: upsertAttendance,
    getAttendanceSummary: getAttendanceSummary,
    markAllPresent: markAllPresent,
    saveMultipleAttendance: saveMultipleAttendance,
    getAttendanceWithFilters: getAttendanceWithFilters,
    getAttendanceSummaryWithFilters: getAttendanceSummaryWithFilters
};
