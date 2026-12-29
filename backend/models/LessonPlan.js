const mongoose = require('mongoose');

const lessonPlanSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  subject: { 
    type: String, 
    required: true,
    enum: ['drawing', 'coloring', 'writing', 'singing', 'dancing', 'other']
  },
  day: {
    type: String,
    required: true,
    enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday']
  },
  session: {
    type: String,
    required: true,
    enum: ['morning', 'afternoon']
  },
  startTime: { type: String, required: true }, // Format: "HH:MM"
  duration: { type: Number, required: true, min: 15, max: 180 }, // Duration in minutes
  objectives: { type: String, required: true, trim: true },
  activities: { type: String, trim: true },
  materials: { type: String, trim: true },
  notes: { type: String, trim: true },
  weekOf: { type: Date, required: true }, // Start of the week (Monday)
  teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  classId: { type: mongoose.Schema.Types.ObjectId, ref: 'Class' },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

// Indexes for efficient queries
lessonPlanSchema.index({ teacherId: 1, weekOf: 1, day: 1, session: 1 });
lessonPlanSchema.index({ weekOf: 1, teacherId: 1 });
lessonPlanSchema.index({ day: 1, session: 1, weekOf: 1 });

// Virtual for end time calculation
lessonPlanSchema.virtual('endTime').get(function() {
  if (!this.startTime || !this.duration) return null;
  
  const [hours, minutes] = this.startTime.split(':').map(Number);
  const startMinutes = hours * 60 + minutes;
  const endMinutes = startMinutes + this.duration;
  
  const endHours = Math.floor(endMinutes / 60);
  const endMins = endMinutes % 60;
  
  return `${endHours.toString().padStart(2, '0')}:${endMins.toString().padStart(2, '0')}`;
});

// Ensure virtual fields are included in JSON output
lessonPlanSchema.set('toJSON', { virtuals: true });
lessonPlanSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('LessonPlan', lessonPlanSchema);