const LessonPlan = require('../models/LessonPlan');
const User = require('../models/User');

// Helper function to get start of week (Monday) from any date
function getStartOfWeek(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Adjust when day is Sunday
  return new Date(d.setDate(diff));
}

// Helper function to format week key
function getWeekKey(date) {
  const startOfWeek = getStartOfWeek(date);
  return startOfWeek.toISOString().split('T')[0];
}

exports.createLessonPlan = async (req, res) => {
  try {
    const userId = req.user.userId;
    const teacher = await User.findById(userId);
    
    if (!teacher || teacher.role !== 'teacher') {
      return res.status(403).json({ 
        success: false, 
        message: 'Only teachers can create lesson plans' 
      });
    }

    const { 
      title, 
      subject, 
      day, 
      session, 
      weekOf 
    } = req.body;

    // Validate required fields
    if (!title || !subject || !day || !session || !weekOf) {
      return res.status(400).json({ 
        success: false, 
        message: 'Missing required fields: title, subject, day, session, weekOf' 
      });
    }

    // Get start of week for consistent storage
    const startOfWeek = getStartOfWeek(new Date(weekOf));

    const lessonPlan = await LessonPlan.create({
      title: title.trim(),
      subject,
      day,
      session,
      startTime: session === 'morning' ? '09:00' : '14:00', // Default times
      duration: 45, // Default duration
      objectives: `Learning objectives for ${title}`, // Default objectives
      weekOf: startOfWeek,
      teacherId: userId
    });

    res.status(201).json({ 
      success: true, 
      data: lessonPlan 
    });

  } catch (err) {
    console.error('Create lesson plan error:', err);
    res.status(500).json({ 
      success: false, 
      message: 'Internal server error' 
    });
  }
};

exports.getLessonPlansForWeek = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { weekOf } = req.query;

    if (!weekOf) {
      return res.status(400).json({ 
        success: false, 
        message: 'weekOf parameter is required' 
      });
    }

    const startOfWeek = getStartOfWeek(new Date(weekOf));

    const lessonPlans = await LessonPlan.find({
      teacherId: userId,
      weekOf: startOfWeek,
      isActive: true
    }).sort({ day: 1, session: 1, startTime: 1 });

    // Organize by day and session
    const organized = {
      monday: { morning: [], afternoon: [] },
      tuesday: { morning: [], afternoon: [] },
      wednesday: { morning: [], afternoon: [] },
      thursday: { morning: [], afternoon: [] },
      friday: { morning: [], afternoon: [] }
    };

    lessonPlans.forEach(lesson => {
      if (organized[lesson.day] && organized[lesson.day][lesson.session]) {
        organized[lesson.day][lesson.session].push(lesson);
      }
    });

    res.json({ 
      success: true, 
      data: organized,
      weekOf: startOfWeek.toISOString().split('T')[0]
    });

  } catch (err) {
    console.error('Get lesson plans error:', err);
    res.status(500).json({ 
      success: false, 
      message: 'Internal server error' 
    });
  }
};

exports.updateLessonPlan = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { id } = req.params;
    
    const lessonPlan = await LessonPlan.findOne({
      _id: id,
      teacherId: userId,
      isActive: true
    });

    if (!lessonPlan) {
      return res.status(404).json({ 
        success: false, 
        message: 'Lesson plan not found' 
      });
    }

    const { 
      title, 
      subject
    } = req.body;

    // Update fields
    if (title !== undefined) lessonPlan.title = title.trim();
    if (subject !== undefined) lessonPlan.subject = subject;

    await lessonPlan.save();

    res.json({ 
      success: true, 
      data: lessonPlan 
    });

  } catch (err) {
    console.error('Update lesson plan error:', err);
    res.status(500).json({ 
      success: false, 
      message: 'Internal server error' 
    });
  }
};

exports.deleteLessonPlan = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { id } = req.params;
    
    const lessonPlan = await LessonPlan.findOne({
      _id: id,
      teacherId: userId,
      isActive: true
    });

    if (!lessonPlan) {
      return res.status(404).json({ 
        success: false, 
        message: 'Lesson plan not found' 
      });
    }

    // Soft delete
    lessonPlan.isActive = false;
    await lessonPlan.save();

    res.json({ 
      success: true, 
      message: 'Lesson plan deleted successfully' 
    });

  } catch (err) {
    console.error('Delete lesson plan error:', err);
    res.status(500).json({ 
      success: false, 
      message: 'Internal server error' 
    });
  }
};

exports.getLessonPlan = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { id } = req.params;
    
    const lessonPlan = await LessonPlan.findOne({
      _id: id,
      teacherId: userId,
      isActive: true
    });

    if (!lessonPlan) {
      return res.status(404).json({ 
        success: false, 
        message: 'Lesson plan not found' 
      });
    }

    res.json({ 
      success: true, 
      data: lessonPlan 
    });

  } catch (err) {
    console.error('Get lesson plan error:', err);
    res.status(500).json({ 
      success: false, 
      message: 'Internal server error' 
    });
  }
};