const Lesson = require('../models/Lesson');
const Submission = require('../models/Submission');
const Class = require('../models/Class');
const User = require('../models/User');

function normalizeBase64(input) {
  if (!input) return null;
  const commaIdx = input.indexOf(',');
  if (commaIdx !== -1) return input.substring(commaIdx + 1);
  return input;
}

async function teacherOwnsClass(teacherUser, classId) {

  const cls = await Class.findById(classId);

  if (!cls || !cls.isActive) {

    return null;
  }
  if (!teacherUser) {

    return null;
  }
  if (teacherUser.role !== 'teacher') {

    return null;
  }
  
  // Check all three matching methods
  const matchesEmail = cls.teacherEmail && 
                       teacherUser.email && 
                       cls.teacherEmail.toLowerCase() === teacherUser.email.toLowerCase();
  
  const matchesIndexNo = cls.teacherIndexNo && 
                         teacherUser.indexNo && 
                         cls.teacherIndexNo === teacherUser.indexNo;
  
  const createdBy = String(cls.createdBy) === String(teacherUser._id);

  const owns = matchesEmail || matchesIndexNo || createdBy;

  return owns ? cls : null;
}

async function getStudentClassDoc(studentUser) {
  if (!studentUser || studentUser.role !== 'student') return null;
  const className = studentUser.profile && studentUser.profile.class;
  if (!className) return null;
  const cls = await Class.findOne({ name: className, isActive: true });
  return cls || null;
}

exports.createLesson = async (req, res) => {
  try {

    const userId = req.user.userId;

    const teacher = await User.findById(userId);

    if (!teacher || teacher.role !== 'teacher') {
      return res.status(403).json({ success: false, message: 'Only teachers can create lessons' });
    }

    const { title, description, classId, dueDate, pdf } = req.body;

    if (!title || !classId || !pdf || !pdf.data) {
      return res.status(400).json({ success: false, message: 'title, classId, and pdf.data are required' });
    }

    const cls = await teacherOwnsClass(teacher, classId);
    if (!cls) {

      return res.status(403).json({ success: false, message: 'You are not assigned to this class' });
    }

    const pdfData = normalizeBase64(pdf.data);
    const lesson = await Lesson.create({
      title: String(title).trim(),
      description: description ? String(description).trim() : undefined,
      classId: cls._id,
      pdf: {
        filename: pdf.filename || 'lesson.pdf',
        mimeType: pdf.mimeType || 'application/pdf',
        size: pdf.size || undefined,
        data: pdfData
      },
      dueDate: dueDate ? new Date(dueDate) : undefined,
      createdBy: teacher._id
    });

    res.status(201).json({ success: true, data: lesson });
  } catch (err) {
    console.error('Create lesson error:', err);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

exports.listLessons = async (req, res) => {
  try {
    const role = req.user.role;
    const user = await User.findById(req.user.userId);

    let filter = { isActive: true };

    if (role === 'teacher') {
      const { classId } = req.query;
      if (classId) {
        const cls = await teacherOwnsClass(user, classId);
        if (!cls) return res.status(403).json({ success: false, data: [] });
        filter.classId = classId;
      } else {
        // Find classes owned by teacher (by email, indexNo, or createdBy)
        const classes = await Class.find({ 
          isActive: true, 
          $or: [
            ...(user.email ? [{teacherEmail:user.email.toLowerCase()}] : []),
            { teacherIndexNo: user.indexNo },
            { createdBy: user._id }
          ] 
        }).select('_id');
        
        if (classes.length === 0) {
          return res.status(200).json({ success: true, data: [] });
        }
        
        filter.classId = { $in: classes.map(c => c._id) };
      }
    } else if (role === 'student') {
      const cls = await getStudentClassDoc(user);
      if (!cls) return res.status(200).json({ success: true, data: [] });
      filter.classId = cls._id;
    } else if (role === 'admin') {
      // Admin can optionally filter by classId
      if (req.query.classId) filter.classId = req.query.classId;
    } else {
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }

    const lessons = await Lesson.find(filter).select('-pdf.data').sort({ createdAt: -1 }).lean();
    res.status(200).json({ success: true, data: lessons });
  } catch (err) {
    console.error('List lessons error:', err);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

exports.getLesson = async (req, res) => {
  try {
    const lesson = await Lesson.findById(req.params.id);
    if (!lesson || !lesson.isActive) return res.status(404).json({ success: false, message: 'Lesson not found' });

    const user = await User.findById(req.user.userId);
    if (user.role === 'teacher') {
      const ok = await teacherOwnsClass(user, lesson.classId);
      if (!ok) return res.status(403).json({ success: false, message: 'Unauthorized' });
    } else if (user.role === 'student') {
      const cls = await getStudentClassDoc(user);
      if (!cls || String(cls._id) !== String(lesson.classId)) return res.status(403).json({ success: false, message: 'Unauthorized' });
    }

    res.status(200).json({ success: true, data: lesson });
  } catch (err) {
    console.error('Get lesson error:', err);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

exports.getLessonPdf = async (req, res) => {
  try {
    const lesson = await Lesson.findById(req.params.id).select('pdf classId');
    if (!lesson) return res.status(404).json({ success: false, message: 'Not found' });

    const user = await User.findById(req.user.userId);
    if (user.role === 'teacher') {
      const ok = await teacherOwnsClass(user, lesson.classId);
      if (!ok) return res.status(403).json({ success: false, message: 'Unauthorized' });
    } else if (user.role === 'student') {
      const cls = await getStudentClassDoc(user);
      if (!cls || String(cls._id) !== String(lesson.classId)) return res.status(403).json({ success: false, message: 'Unauthorized' });
    }

    const { filename, mimeType, data } = lesson.pdf || {};
    res.status(200).json({ success: true, data: { filename, mimeType: mimeType || 'application/pdf', base64: data } });
  } catch (err) {
    console.error('Get lesson pdf error:', err);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

exports.submitAnswer = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user || user.role !== 'student') return res.status(403).json({ success: false, message: 'Only students can submit answers' });

    const { lessonId, pdf } = req.body;
    if (!lessonId || !pdf || !pdf.data) return res.status(400).json({ success: false, message: 'lessonId and pdf.data are required' });

    const lesson = await Lesson.findById(lessonId);
    if (!lesson || !lesson.isActive) return res.status(404).json({ success: false, message: 'Lesson not found' });

    const cls = await getStudentClassDoc(user);
    if (!cls || String(cls._id) !== String(lesson.classId)) return res.status(403).json({ success: false, message: 'You are not in this class' });

    const pdfData = normalizeBase64(pdf.data);

    let submission = await Submission.findOne({ lessonId, studentId: user._id });
    if (!submission) {
      submission = await Submission.create({
        lessonId,
        classId: lesson.classId,
        studentId: user._id,
        pdf: {
          filename: pdf.filename || 'submission.pdf',
          mimeType: pdf.mimeType || 'application/pdf',
          size: pdf.size || undefined,
          data: pdfData
        }
      });
    } else {
      submission.pdf = {
        filename: pdf.filename || submission.pdf?.filename || 'submission.pdf',
        mimeType: pdf.mimeType || submission.pdf?.mimeType || 'application/pdf',
        size: pdf.size || submission.pdf?.size,
        data: pdfData
      };
      submission.grade = undefined;
      submission.feedback = undefined;
      submission.gradedBy = undefined;
      submission.gradedAt = undefined;
      await submission.save();
    }

    res.status(201).json({ success: true, data: submission });
  } catch (err) {
    console.error('Submit answer error:', err);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

exports.listSubmissions = async (req, res) => {
  try {
    const teacher = await User.findById(req.user.userId);
    if (!teacher || teacher.role !== 'teacher') return res.status(403).json({ success: false, message: 'Only teachers can view submissions' });

    const { lessonId } = req.query;
    if (!lessonId) return res.status(400).json({ success: false, message: 'lessonId is required' });

    const lesson = await Lesson.findById(lessonId);
    if (!lesson) return res.status(404).json({ success: false, message: 'Lesson not found' });

    const ok = await teacherOwnsClass(teacher, lesson.classId);
    if (!ok) return res.status(403).json({ success: false, message: 'Unauthorized' });

    const subs = await Submission.find({ lessonId, isActive: true })
      .populate('studentId', 'firstName lastName fullName indexNo email')
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({ success: true, data: subs });
  } catch (err) {
    console.error('List submissions error:', err);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

exports.getSubmissionPdf = async (req, res) => {
  try {
    const sub = await Submission.findById(req.params.id);
    if (!sub || !sub.isActive) return res.status(404).json({ success: false, message: 'Submission not found' });

    const user = await User.findById(req.user.userId);

    if (user.role === 'student') {
      if (String(sub.studentId) !== String(user._id)) return res.status(403).json({ success: false, message: 'Unauthorized' });
    } else if (user.role === 'teacher') {
      const ok = await teacherOwnsClass(user, sub.classId);
      if (!ok) return res.status(403).json({ success: false, message: 'Unauthorized' });
    } else if (user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }

    const { filename, mimeType, data } = sub.pdf || {};
    res.status(200).json({ success: true, data: { filename, mimeType: mimeType || 'application/pdf', base64: data } });
  } catch (err) {
    console.error('Get submission pdf error:', err);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

exports.gradeSubmission = async (req, res) => {
  try {
    const teacher = await User.findById(req.user.userId);
    if (!teacher || teacher.role !== 'teacher') return res.status(403).json({ success: false, message: 'Only teachers can grade' });

    const { grade, feedback } = req.body;
    const sub = await Submission.findById(req.params.id);
    if (!sub) return res.status(404).json({ success: false, message: 'Submission not found' });

    const ok = await teacherOwnsClass(teacher, sub.classId);
    if (!ok) return res.status(403).json({ success: false, message: 'Unauthorized' });

    if (grade == null || isNaN(Number(grade))) return res.status(400).json({ success: false, message: 'grade is required' });

    sub.grade = Number(grade);
    sub.feedback = feedback ? String(feedback).trim() : undefined;
    sub.gradedBy = teacher._id;
    sub.gradedAt = new Date();
    await sub.save();

    const populated = await Submission.findById(sub._id)
      .populate('studentId', 'firstName lastName fullName indexNo email')
      .lean();

    res.status(200).json({ success: true, data: populated });
  } catch (err) {
    console.error('Grade submission error:', err);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

exports.getMySubmissionForLesson = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user || user.role !== 'student') return res.status(403).json({ success: false, message: 'Only students' });

    const { lessonId } = req.params;
    const sub = await Submission.findOne({ lessonId, studentId: user._id });
    if (!sub) return res.status(200).json({ success: true, data: null });

    res.status(200).json({ success: true, data: sub });
  } catch (err) {
    console.error('Get my submission error:', err);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

exports.getMyGrades = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user || user.role !== 'student') return res.status(403).json({ success: false, message: 'Only students can view their grades' });

    // Get student's class
    const cls = await getStudentClassDoc(user);
    if (!cls) return res.status(200).json({ success: true, data: [] });

    // Get all submissions for this student in their class with lesson details
    const submissions = await Submission.find({ 
      studentId: user._id, 
      classId: cls._id,
      isActive: true
    })
      .populate('lessonId', 'title dueDate description')
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({ success: true, data: submissions });
  } catch (err) {
    console.error('Get my grades error:', err);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};
