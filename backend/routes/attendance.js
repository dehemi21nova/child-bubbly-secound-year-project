const express = require('express');
const router = express.Router();
const { 
    markAttendance, 
    getStudentAttendance, 
    getClassAttendance, 
    confirmAttendance, 
    getAttendanceSummary,
    updateAttendanceById,
    upsertAttendance,
    markAllPresent,
    saveMultipleAttendance,
    getAttendanceWithFilters,
    getAttendanceSummaryWithFilters
} = require('../controllers/attendanceController');
const { authMiddleware, teacherClassAccessMiddleware } = require('../middleware/auth');

// Student routes
router.post('/mark', authMiddleware, markAttendance);
router.get('/student/:studentId', authMiddleware, getStudentAttendance);

// Teacher/Admin routes with class access validation
router.get('/class/:classId', authMiddleware, teacherClassAccessMiddleware, getClassAttendance);
router.post('/confirm/:attendanceId', authMiddleware, teacherClassAccessMiddleware, confirmAttendance);
router.put('/:attendanceId', authMiddleware, teacherClassAccessMiddleware, updateAttendanceById);
router.post('/upsert', authMiddleware, teacherClassAccessMiddleware, upsertAttendance);
router.post('/mark-all-present', authMiddleware, teacherClassAccessMiddleware, markAllPresent);
router.post('/save-multiple', authMiddleware, teacherClassAccessMiddleware, saveMultipleAttendance);

// Admin routes
router.get('/summary', authMiddleware, (req,res,next) => {
    if (req.user.role === 'student') return next();
    return teacherClassAccessMiddleware(req,res,next);
}, getAttendanceSummary);

// Advanced filtering and summary endpoints (Admin/Teacher with class validation)
router.get('/filter/records', authMiddleware, teacherClassAccessMiddleware, getAttendanceWithFilters);
router.get('/filter/summary', authMiddleware, teacherClassAccessMiddleware, getAttendanceSummaryWithFilters);

module.exports = router;
