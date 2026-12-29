const express = require('express');
const router = express.Router();
const { authMiddleware, roleMiddleware } = require('../middleware/auth');
const ctrl = require('../controllers/lmsController');

router.use(authMiddleware);

// Lessons
router.post('/lessons', roleMiddleware(['teacher']), ctrl.createLesson);
router.get('/lessons', ctrl.listLessons);
router.get('/lessons/:id', ctrl.getLesson);
router.get('/lessons/:id/pdf', ctrl.getLessonPdf);
router.get('/lessons/:lessonId/my-submission', roleMiddleware(['student']), ctrl.getMySubmissionForLesson);

// Submissions
router.post('/submissions', roleMiddleware(['student']), ctrl.submitAnswer);
router.get('/submissions', roleMiddleware(['teacher','admin']), ctrl.listSubmissions);
router.get('/submissions/:id/pdf', ctrl.getSubmissionPdf);
router.post('/submissions/:id/grade', roleMiddleware(['teacher']), ctrl.gradeSubmission);
router.get('/my-grades', roleMiddleware(['student']), ctrl.getMyGrades);

module.exports = router;
