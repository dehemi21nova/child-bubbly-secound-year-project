const mongoose = require('mongoose');

const lessonSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, trim: true },
  classId: { type: mongoose.Schema.Types.ObjectId, ref: 'Class', required: true },
  pdf: {
    filename: String,
    mimeType: { type: String, default: 'application/pdf' },
    size: Number,
    data: { type: String, required: true }
  },
  dueDate: { type: Date },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

lessonSchema.index({ classId: 1, createdAt: -1 });
lessonSchema.index({ createdBy: 1, classId: 1 });

module.exports = mongoose.model('Lesson', lessonSchema);
