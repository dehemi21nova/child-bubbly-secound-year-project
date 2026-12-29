const express = require('express');
const router = express.Router();
const { authMiddleware, roleMiddleware } = require('../middleware/auth');
const ctrl = require('../controllers/lessonPlanController');

router.use(authMiddleware);
router.use(roleMiddleware(['teacher'])); // Only teachers can access lesson plans

// Create a new lesson plan
router.post('/', ctrl.createLessonPlan);

// Get lesson plans for a specific week
router.get('/week', ctrl.getLessonPlansForWeek);

// Get a specific lesson plan
router.get('/:id', ctrl.getLessonPlan);

// Update a lesson plan
router.put('/:id', ctrl.updateLessonPlan);

// Delete a lesson plan
router.delete('/:id', ctrl.deleteLessonPlan);

module.exports = router;