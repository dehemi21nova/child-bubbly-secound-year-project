const TeacherAttendance = require('../models/TeacherAttendance');
const User = require('../models/User');

// Mark teacher attendance (by teacher)
const markTeacherAttendance = async (req, res) => {
    try {
        const { status = 'present', notes = '', leaveType = null } = req.body;
        const teacherId = req.user.userId;

        const teacher = await User.findById(teacherId);
        if (!teacher || teacher.role !== 'teacher') {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Teacher privileges required.'
            });
        }

        // Use UTC start/end of today
        const now = new Date();
        const startOfDay = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
        const endOfDay = new Date(startOfDay);
        endOfDay.setUTCDate(startOfDay.getUTCDate() + 1);

        // Check if attendance already marked for today
        let attendance = await TeacherAttendance.findOne({
            teacher: teacher._id,
            date: {
                $gte: startOfDay,
                $lt: endOfDay
            }
        });

        if (attendance && attendance.markedByTeacher) {
            return res.status(400).json({
                success: false,
                message: 'Attendance already marked for today'
            });
        }

        if (!attendance) {
            attendance = new TeacherAttendance({
                teacher: teacher._id,
                date: startOfDay,
                status,
                notes,
                markedByTeacher: true
            });
            if (status === 'on-leave' && leaveType) {
                attendance.leaveType = leaveType;
            }
        } else {
            attendance.status = status;
            attendance.notes = notes;
            attendance.markedByTeacher = true;
            if (status === 'on-leave' && leaveType) {
                attendance.leaveType = leaveType;
            } else {
                attendance.leaveType = undefined;
            }
        }

        await attendance.save();
        
        const populated = await TeacherAttendance.findById(attendance._id)
            .populate('teacher', 'firstName lastName fullName email')
            .lean();

        res.status(200).json({
            success: true,
            message: 'Attendance marked successfully',
            attendance: populated
        });
    } catch (error) {
        console.error('Error marking teacher attendance:', error);
        res.status(500).json({
            success: false,
            message: 'Error marking attendance',
            error: error.message
        });
    }
};

// Get all teachers for attendance management
const getAllTeachersForAttendance = async (req, res) => {
    try {
        // Only fetch active teachers
        const teachers = await User.find({ 
            role: 'teacher',
            isActive: { $ne: false }  // Only active teachers (isActive is not false)
        })
            .select('firstName lastName fullName email isActive')
            .sort({ firstName: 1 })
            .lean();

        res.status(200).json({
            success: true,
            data: teachers
        });
    } catch (error) {
        console.error('Error fetching teachers:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching teachers',
            error: error.message
        });
    }
};

// Get teacher attendance by date
const getTeacherAttendanceByDate = async (req, res) => {
    try {
        const { date } = req.query;

        let queryDate;
        if (date) {
            queryDate = new Date(date + 'T00:00:00.000Z');
        } else {
            const now = new Date();
            queryDate = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
        }

        const startOfDay = new Date(queryDate);
        const endOfDay = new Date(queryDate);
        endOfDay.setUTCDate(startOfDay.getUTCDate() + 1);

        // Get all active teachers
        const teachers = await User.find({ 
            role: 'teacher',
            isActive: { $ne: false }  // Only active teachers
        })
            .select('firstName lastName fullName email isActive')
            .sort({ firstName: 1 })
            .lean();

        // Get attendance records for this date
        const attendanceRecords = await TeacherAttendance.find({
            date: { $gte: startOfDay, $lt: endOfDay }
        })
            .populate('teacher', 'firstName lastName fullName email')
            .populate('confirmedBy', 'name')
            .lean();

        // Merge teachers with attendance records
        const finalList = teachers.map(teacher => {
            const attendance = attendanceRecords.find(rec =>
                rec.teacher && rec.teacher._id.toString() === teacher._id.toString()
            );

            if (attendance) {
                return {
                    _id: attendance._id,
                    date: attendance.date,
                    status: attendance.status,
                    notes: attendance.notes || '',
                    markedByTeacher: attendance.markedByTeacher || false,
                    markedByAdmin: attendance.markedByAdmin || false,
                    leaveType: attendance.leaveType || null,
                    confirmedBy: attendance.confirmedBy || null,
                    createdAt: attendance.createdAt,
                    updatedAt: attendance.updatedAt,
                    teacher: {
                        _id: teacher._id,
                        firstName: teacher.firstName,
                        lastName: teacher.lastName,
                        fullName: teacher.fullName,
                        email: teacher.email,
                        name: teacher.fullName || `${teacher.firstName} ${teacher.lastName}`
                    }
                };
            } else {
                return {
                    _id: null,
                    date: startOfDay,
                    status: null,
                    notes: '',
                    markedByTeacher: false,
                    markedByAdmin: false,
                    leaveType: null,
                    teacher: {
                        _id: teacher._id,
                        firstName: teacher.firstName,
                        lastName: teacher.lastName,
                        fullName: teacher.fullName,
                        email: teacher.email,
                        name: teacher.fullName || `${teacher.firstName} ${teacher.lastName}`
                    }
                };
            }
        });

        res.status(200).json({
            success: true,
            data: finalList
        });
    } catch (error) {
        console.error('Error fetching teacher attendance by date:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching attendance',
            error: error.message
        });
    }
};

// Update teacher attendance (by admin)
const updateTeacherAttendance = async (req, res) => {
    try {
        const { id } = req.params;
        const { status, notes, leaveType } = req.body;

        let attendance = await TeacherAttendance.findById(id);
        if (!attendance) {
            return res.status(404).json({
                success: false,
                message: 'Attendance record not found'
            });
        }

        if (status) attendance.status = status;
        if (typeof notes === 'string') attendance.notes = notes;
        if (status === 'on-leave' && leaveType) {
            attendance.leaveType = leaveType;
        } else {
            attendance.leaveType = undefined;
        }

        attendance.markedByAdmin = true;
        attendance.confirmedBy = req.user.userId;
        attendance.confirmedAt = new Date();

        await attendance.save();

        const updated = await TeacherAttendance.findById(attendance._id)
            .populate('teacher', 'firstName lastName fullName email')
            .populate('confirmedBy', 'name')
            .lean();

        res.status(200).json({
            success: true,
            message: 'Attendance updated successfully',
            attendance: updated
        });
    } catch (error) {
        console.error('Error updating teacher attendance:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating attendance',
            error: error.message
        });
    }
};

// Delete teacher attendance
const deleteTeacherAttendance = async (req, res) => {
    try {
        const { id } = req.params;

        const attendance = await TeacherAttendance.findByIdAndDelete(id);
        if (!attendance) {
            return res.status(404).json({
                success: false,
                message: 'Attendance record not found'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Attendance deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting teacher attendance:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting attendance',
            error: error.message
        });
    }
};

// Get teacher attendance summary
const getTeacherAttendanceSummary = async (req, res) => {
    try {
        const { startDate, endDate, teacherId } = req.query;

        const match = {};

        if (startDate && endDate) {
            match.date = {
                $gte: new Date(startDate),
                $lte: new Date(endDate)
            };
        }

        if (teacherId) {
            match.teacher = teacherId;
        }

        const summary = await TeacherAttendance.aggregate([
            { $match: match },
            {
                $group: {
                    _id: {
                        teacher: '$teacher',
                        status: '$status'
                    },
                    count: { $sum: 1 }
                }
            },
            {
                $group: {
                    _id: '$_id.teacher',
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
                    as: 'teacherInfo'
                }
            },
            { $unwind: '$teacherInfo' },
            {
                $project: {
                    _id: 0,
                    teacher: {
                        _id: '$_id',
                        name: '$teacherInfo.fullName',
                        email: '$teacherInfo.email'
                    },
                    attendance: 1,
                    total: 1
                }
            }
        ]);

        res.status(200).json({
            success: true,
            data: summary
        });
    } catch (error) {
        console.error('Error fetching teacher attendance summary:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching summary',
            error: error.message
        });
    }
};

// Bulk update teacher attendance
const bulkUpdateTeacherAttendance = async (req, res) => {
    try {
        const { updates } = req.body;

        if (!Array.isArray(updates) || updates.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Updates array is required'
            });
        }

        const results = [];
        for (const update of updates) {
            const { id, status, notes, leaveType } = update;

            let attendance = await TeacherAttendance.findById(id);
            if (!attendance) continue;

            if (status) attendance.status = status;
            if (typeof notes === 'string') attendance.notes = notes;
            if (status === 'on-leave' && leaveType) {
                attendance.leaveType = leaveType;
            } else {
                attendance.leaveType = undefined;
            }

            attendance.markedByAdmin = true;
            attendance.confirmedBy = req.user.userId;
            attendance.confirmedAt = new Date();

            await attendance.save();
            results.push(attendance);
        }

        res.status(200).json({
            success: true,
            message: 'Bulk update completed',
            updated: results.length
        });
    } catch (error) {
        console.error('Error bulk updating teacher attendance:', error);
        res.status(500).json({
            success: false,
            message: 'Error bulk updating attendance',
            error: error.message
        });
    }
};

// Mark all teachers as present for a specific date
const markAllTeachersPresent = async (req, res) => {
    try {
        const { date } = req.body;

        let queryDate;
        if (date) {
            queryDate = new Date(date + 'T00:00:00.000Z');
        } else {
            const now = new Date();
            queryDate = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
        }

        const startOfDay = new Date(queryDate);
        const endOfDay = new Date(queryDate);
        endOfDay.setUTCDate(startOfDay.getUTCDate() + 1);

        // Get all active teachers
        const teachers = await User.find({ 
            role: 'teacher',
            isActive: { $ne: false }
        }).select('_id firstName lastName fullName email');

        let updatedCount = 0;

        for (const teacher of teachers) {
            // Check if attendance already exists
            let attendance = await TeacherAttendance.findOne({
                teacher: teacher._id,
                date: { $gte: startOfDay, $lt: endOfDay }
            });

            if (attendance) {
                // Update existing record
                attendance.status = 'present';
                attendance.markedByAdmin = true;
                attendance.confirmedBy = req.user.userId;
                attendance.confirmedAt = new Date();
                attendance.notes = '';
                attendance.leaveType = undefined;
            } else {
                // Create new record
                attendance = new TeacherAttendance({
                    teacher: teacher._id,
                    date: startOfDay,
                    status: 'present',
                    markedByAdmin: true,
                    confirmedBy: req.user.userId,
                    confirmedAt: new Date(),
                    notes: '',
                    leaveType: undefined
                });
            }

            await attendance.save();
            updatedCount++;
        }

        res.status(200).json({
            success: true,
            message: `Marked ${updatedCount} teachers as present`,
            updated: updatedCount
        });
    } catch (error) {
        console.error('Error marking all teachers present:', error);
        res.status(500).json({
            success: false,
            message: 'Error marking all teachers present',
            error: error.message
        });
    }
};

// Save multiple attendance changes
const saveMultipleAttendanceChanges = async (req, res) => {
    try {
        const { attendances, date } = req.body;

        if (!Array.isArray(attendances) || attendances.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Attendances array is required'
            });
        }

        let queryDate;
        if (date) {
            queryDate = new Date(date + 'T00:00:00.000Z');
        } else {
            const now = new Date();
            queryDate = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
        }

        const startOfDay = new Date(queryDate);
        const endOfDay = new Date(queryDate);
        endOfDay.setUTCDate(startOfDay.getUTCDate() + 1);

        const results = [];
        let successCount = 0;

        for (const attendanceData of attendances) {
            try {
                const { teacherId, status, notes } = attendanceData;

                if (!status) {
                    console.warn(`Status not provided for teacher ${teacherId}. Skipping.`);
                    continue;
                }

                // Find or create attendance record
                let attendance = await TeacherAttendance.findOne({
                    teacher: teacherId,
                    date: { $gte: startOfDay, $lt: endOfDay }
                });

                if (attendance) {
                    // Update existing record
                    attendance.status = status;
                    attendance.notes = notes || '';
                    attendance.markedByAdmin = true;
                    attendance.confirmedBy = req.user.userId;
                    attendance.confirmedAt = new Date();
                    if (status !== 'on-leave') {
                        attendance.leaveType = undefined;
                    }
                } else {
                    // Create new record
                    attendance = new TeacherAttendance({
                        teacher: teacherId,
                        date: startOfDay,
                        status: status,
                        notes: notes || '',
                        markedByAdmin: true,
                        confirmedBy: req.user.userId,
                        confirmedAt: new Date()
                    });
                }

                await attendance.save();
                results.push(attendance._id);
                successCount++;
            } catch (error) {
                console.error(`Error updating attendance for teacher ${attendanceData.teacherId}:`, error);
            }
        }

        res.status(200).json({
            success: true,
            message: `${successCount} attendance record(s) saved successfully`,
            updated: successCount,
            results
        });
    } catch (error) {
        console.error('Error saving multiple attendance changes:', error);
        res.status(500).json({
            success: false,
            message: 'Error saving attendance changes',
            error: error.message
        });
    }
};

// Get attendance records for the logged-in teacher only
const getMyAttendance = async (req, res) => {
    try {
        const teacherId = req.user.userId;
        const { date, period = 'daily', fromDate, toDate, year, month } = req.query;

        // Verify that the user is a teacher
        const teacher = await User.findById(teacherId);
        if (!teacher || teacher.role !== 'teacher') {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Teacher privileges required.'
            });
        }

        let matchCondition = { teacher: teacherId };
        
        // Handle different periods
        if (period === 'daily' && date) {
            const selectedDate = new Date(date + 'T00:00:00.000Z');
            const startOfDay = new Date(selectedDate);
            const endOfDay = new Date(selectedDate);
            endOfDay.setUTCDate(startOfDay.getUTCDate() + 1);
            
            matchCondition.date = {
                $gte: startOfDay,
                $lt: endOfDay
            };
        } else if (period === 'weekly' && fromDate && toDate) {
            matchCondition.date = {
                $gte: new Date(fromDate + 'T00:00:00.000Z'),
                $lte: new Date(toDate + 'T23:59:59.999Z')
            };
        } else if (period === 'monthly' && year && month) {
            const startOfMonth = new Date(year, month - 1, 1);
            const endOfMonth = new Date(year, month, 0);
            matchCondition.date = {
                $gte: startOfMonth,
                $lte: endOfMonth
            };
        } else if (period === 'yearly' && year) {
            const startOfYear = new Date(year, 0, 1);
            const endOfYear = new Date(year, 11, 31);
            matchCondition.date = {
                $gte: startOfYear,
                $lte: endOfYear
            };
        }

        // Get attendance records for the teacher
        const attendanceRecords = await TeacherAttendance.find(matchCondition)
            .populate('teacher', 'firstName lastName fullName email')
            .populate('confirmedBy', 'firstName lastName fullName')
            .sort({ date: -1 })
            .lean();

        // Format dates to match frontend expectations (YYYY-MM-DD format)
        const formattedRecords = attendanceRecords.map(record => ({
            ...record,
            date: new Date(record.date).toISOString().split('T')[0]
        }));

        // Calculate summary statistics
        const summary = {
            totalRecords: formattedRecords.length,
            present: formattedRecords.filter(r => r.status === 'present').length,
            absent: formattedRecords.filter(r => r.status === 'absent').length,
            late: formattedRecords.filter(r => r.status === 'late').length,
            excused: formattedRecords.filter(r => r.status === 'excused').length,
            onLeave: formattedRecords.filter(r => r.status === 'on-leave').length
        };

        res.status(200).json({
            success: true,
            data: {
                records: formattedRecords,
                summary: summary,
                teacher: {
                    _id: teacher._id,
                    name: teacher.fullName || `${teacher.firstName} ${teacher.lastName}`,
                    email: teacher.email
                }
            }
        });

    } catch (error) {
        console.error('Error fetching teacher attendance records:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching attendance records',
            error: error.message
        });
    }
};

// Get teacher attendance with advanced filtering (date, period, teacher)
const getTeacherAttendanceWithFilters = async (req, res) => {
    try {
        const { teacherId, startDate, endDate, period, status } = req.query;

        const match = {};

        // Add teacher filter
        if (teacherId) {
            match.teacher = teacherId;
        }

        // Add status filter
        if (status) {
            match.status = status;
        }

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

        const records = await TeacherAttendance.find(match)
            .populate('teacher', 'firstName lastName fullName email')
            .populate('confirmedBy', 'name')
            .sort({ date: -1, 'teacher.firstName': 1 })
            .lean();

        res.status(200).json({ 
            success: true, 
            data: records, 
            count: records.length 
        });
    } catch (error) {
        console.error('Error fetching teacher attendance with filters:', error);
        res.status(500).json({ 
            success: false,
            message: 'Error fetching attendance', 
            error: error.message 
        });
    }
};

// Get teacher attendance summary with statistics (period, teacher)
const getTeacherAttendanceSummaryWithFilters = async (req, res) => {
    try {
        const { teacherId, startDate, endDate, period } = req.query;

        const match = {};

        // Add teacher filter
        if (teacherId) {
            match.teacher = teacherId;
        }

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
                case 'all-time':
                    // No date restriction for all-time
                    break;
                default:
                    break;
            }

            if (start && end) {
                match.date = { $gte: start, $lt: end };
            }
        } else if (startDate && endDate) {
            const start = new Date(startDate + 'T00:00:00.000Z');
            const end = new Date(endDate + 'T23:59:59.999Z');
            match.date = { $gte: start, $lte: end };
        } else if (startDate) {
            const start = new Date(startDate + 'T00:00:00.000Z');
            const end = new Date(start);
            end.setUTCDate(start.getUTCDate() + 1);
            match.date = { $gte: start, $lt: end };
        }

        // Aggregate attendance data
        const summary = await TeacherAttendance.aggregate([
            { $match: match },
            {
                $facet: {
                    byTeacher: [
                        {
                            $group: {
                                _id: '$teacher',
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
                                onLeave: {
                                    $sum: {
                                        $cond: [{ $eq: ['$status', 'on-leave'] }, 1, 0]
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
                                as: 'teacherInfo'
                            }
                        },
                        { $unwind: '$teacherInfo' },
                        {
                            $project: {
                                teacherId: '$_id',
                                teacherName: { $concat: ['$teacherInfo.firstName', ' ', '$teacherInfo.lastName'] },
                                email: '$teacherInfo.email',
                                present: 1,
                                absent: 1,
                                late: 1,
                                excused: 1,
                                onLeave: 1,
                                total: 1,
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
                        { $sort: { teacherName: 1 } }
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
                                totalOnLeave: {
                                    $sum: {
                                        $cond: [{ $eq: ['$status', 'on-leave'] }, 1, 0]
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
                                totalOnLeave: 1,
                                totalRecords: 1,
                                overallRate: {
                                    $cond: [
                                        { $gt: ['$totalRecords', 0] },
                                        {
                                            $round: [
                                                {
                                                    $multiply: [
                                                        { $divide: ['$totalPresent', '$totalRecords'] },
                                                        100
                                                    ]
                                                },
                                                2
                                            ]
                                        },
                                        0
                                    ]
                                }
                            }
                        }
                    ]
                }
            }
        ]);

        const teacherSummary = summary[0]?.byTeacher || [];
        const overallStats = summary[0]?.overallStats[0] || {
            totalPresent: 0,
            totalAbsent: 0,
            totalLate: 0,
            totalExcused: 0,
            totalOnLeave: 0,
            totalRecords: 0,
            overallRate: 0
        };

        res.status(200).json({
            success: true,
            data: {
                teacherSummary,
                overallStats,
                filters: { teacherId, startDate, endDate, period }
            }
        });
    } catch (error) {
        console.error('Error fetching teacher attendance summary with filters:', error);
        res.status(500).json({ 
            success: false,
            message: 'Error fetching attendance summary', 
            error: error.message 
        });
    }
};

module.exports = {
    markTeacherAttendance,
    getAllTeachersForAttendance,
    getTeacherAttendanceByDate,
    updateTeacherAttendance,
    deleteTeacherAttendance,
    getTeacherAttendanceSummary,
    bulkUpdateTeacherAttendance,
    markAllTeachersPresent,
    saveMultipleAttendanceChanges,
    getMyAttendance,
    getTeacherAttendanceWithFilters,
    getTeacherAttendanceSummaryWithFilters
};
