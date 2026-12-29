const mongoose = require('mongoose');

const teacherAttendanceSchema = new mongoose.Schema({
    teacher: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    date: {
        type: Date,
        required: true,
        default: Date.now
    },
    markedByTeacher: {
        type: Boolean,
        default: false
    },
    markedByAdmin: {
        type: Boolean,
        default: false
    },
    status: {
        type: String,
        enum: ['present', 'absent', 'late', 'excused', 'on-leave', null],
        default: null
    },
    notes: {
        type: String,
        trim: true
    },
    leaveType: {
        type: String,
        enum: {
            values: ['sick', 'casual', 'emergency', 'other'],
            message: 'Leave type must be one of: sick, casual, emergency, other'
        },
        default: undefined,
        sparse: true
    },
    confirmedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    confirmedAt: {
        type: Date
    }
}, {
    timestamps: true
});

// Index for faster queries
teacherAttendanceSchema.index({ teacher: 1, date: 1 }, { unique: true });
teacherAttendanceSchema.index({ date: 1 });

module.exports = mongoose.model('TeacherAttendance', teacherAttendanceSchema);
