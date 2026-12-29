const mongoose = require('mongoose');

const submissionSchema = new mongoose.Schema({
  lessonId: { type: mongoose.Schema.Types.ObjectId, ref: 'Lesson', required: true },
  classId: { type: mongoose.Schema.Types.ObjectId, ref: 'Class', required: true },
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  pdf: {
    filename: String,
    mimeType: { type: String, default: 'application/pdf' },
    size: Number,
    data: { type: String, required: true }
  },
  grade: { type: Number, min: 0, max: 100 },
  feedback: { type: String },
  gradedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  gradedAt: { type: Date },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

submissionSchema.index({ lessonId: 1, studentId: 1 }, { unique: false });
submissionSchema.index({ classId: 1, createdAt: -1 });

module.exports = mongoose.model('Submission', submissionSchema);
