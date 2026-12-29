const express = require('express');
const router = express.Router();
const {
    markTeacherAttendance,
    getAllTeachersForAttendance,
    getTeacherAttendanceByDate,
    updateTeacherAttendance,
    deleteTeacherAttendance,
    getTeacherAttendanceSummary,
    bulkUpdateTeacherAttendance,
    markAllTeachersPresent,
    saveMultipleAttendanceChanges,
    getMyAttendance,
    getTeacherAttendanceWithFilters,
    getTeacherAttendanceSummaryWithFilters
} = require('../controllers/teacherAttendanceController');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

// Teacher routes
router.post('/mark', authMiddleware, markTeacherAttendance);
router.get('/my-attendance', authMiddleware, getMyAttendance);

// Admin routes - IMPORTANT: More specific routes should come FIRST before parameterized routes like /:id
// Advanced filtering and summary endpoints (Admin) - MUST be before /:id route
router.get('/filter/records', authMiddleware, adminMiddleware, getTeacherAttendanceWithFilters);
router.get('/filter/summary', authMiddleware, adminMiddleware, getTeacherAttendanceSummaryWithFilters);

// Static routes
router.get('/teachers', authMiddleware, adminMiddleware, getAllTeachersForAttendance);
router.get('/by-date', authMiddleware, adminMiddleware, getTeacherAttendanceByDate);
router.get('/summary', authMiddleware, adminMiddleware, getTeacherAttendanceSummary);
router.post('/bulk-update', authMiddleware, adminMiddleware, bulkUpdateTeacherAttendance);
router.post('/mark-all-present', authMiddleware, adminMiddleware, markAllTeachersPresent);
router.post('/save-multiple', authMiddleware, adminMiddleware, saveMultipleAttendanceChanges);

// Parameterized routes - MUST come AFTER specific routes
router.put('/:id', authMiddleware, adminMiddleware, updateTeacherAttendance);
router.delete('/:id', authMiddleware, adminMiddleware, deleteTeacherAttendance);

module.exports = router;
