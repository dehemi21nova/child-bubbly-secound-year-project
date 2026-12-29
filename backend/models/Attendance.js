const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
    student: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'Student ID is required']
    },
    class: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Class',
        required: [true, 'Class ID is required']
    },
    date: {
        type: Date,
        required: [true, 'Date is required'],
        default: Date.now,
        index: true
    },
    markedByStudent: {
        type: Boolean,
        default: false
    },
    markedByTeacher: {
        type: Boolean,
        default: false
    },
    status: {
        type: String,
        enum: {
            values: ['present', 'absent', 'late', 'excused', null],
            message: 'Status must be one of: present, absent, late, excused, or null'
        },
        default: null
    },
    notes: {
        type: String,
        trim: true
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

// Index for faster queries - using sparse to handle null values better
attendanceSchema.index({ student: 1, date: 1 }, { unique: true, sparse: false });
attendanceSchema.index({ class: 1, date: 1 });
attendanceSchema.index({ student: 1, class: 1 });

// Add error handling for duplicate key errors
attendanceSchema.post('save', function(error, doc, next) {
    if (error.name === 'MongoServerError' && error.code === 11000) {
        const field = Object.keys(error.keyPattern)[0];
        next(new Error(`Duplicate value for ${field}. Attendance already exists for this student on this date.`));
    } else {
        next(error);
    }
});

module.exports = mongoose.model('Attendance', attendanceSchema);

