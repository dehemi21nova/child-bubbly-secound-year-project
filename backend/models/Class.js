const mongoose = require('mongoose');

const classSchema = new mongoose.Schema({
    classId: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        match: /^CLL/, // Must start with 'CLL'
        minlength: 3
    },
    name: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    teacher: {
        type: String,
        required: true,
        trim: true
    },
    teacherIndexNo: {
        type: String,
        sparse: true, // Allow null values for multiple documents
        unique: true, // Ensure each teacher is assigned to only one class
        trim: true
    },
    teacherEmail: {
        type: String,
        trim: true,
        lowercase: true
    },
    totalStudents: {
        type: Number,
        min: 0,
        max: 100
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    isActive: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true
});

// Index for faster queries
classSchema.index({ createdBy: 1 });
classSchema.index({ isActive: 1 });

module.exports = mongoose.model('Class', classSchema);