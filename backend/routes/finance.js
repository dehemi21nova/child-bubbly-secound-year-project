const express = require('express');
const router = express.Router();
const {
    getFinanceByClassAndMonth,
    getFinanceSummary,
    markPayment,
    initializeMonthlyRecords,
    getPaidStudents,
    getUnpaidStudents,
    getStudentsByClass
} = require('../controllers/financeController');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

// All routes require admin authentication
router.use(authMiddleware);
router.get('/mine', roleMiddleware(['student']), async (req,res,next) => {
    try { const records = await require('../models/Finance').find({student:req.user.userId}).select('month year amount paidAmount pendingAmount paymentStatus').sort({month:-1}).lean(); res.json({success:true,data:records}); } catch(err) { next(err); }
});
router.use(roleMiddleware(['admin']));

// @route   GET /api/finance/students
// @desc    Get all students for a class with their finance status
// @access  Private (Admin only)
router.get('/students', getStudentsByClass);

// @route   GET /api/finance/records
// @desc    Get finance records by class and month
// @access  Private (Admin only)
router.get('/records', getFinanceByClassAndMonth);

// @route   GET /api/finance/summary
// @desc    Get finance summary by class and month
// @access  Private (Admin only)
router.get('/summary', getFinanceSummary);

// @route   GET /api/finance/paid
// @desc    Get paid students by class and month
// @access  Private (Admin only)
router.get('/paid', getPaidStudents);

// @route   GET /api/finance/unpaid
// @desc    Get unpaid students by class and month
// @access  Private (Admin only)
router.get('/unpaid', getUnpaidStudents);

// @route   POST /api/finance/initialize
// @desc    Initialize monthly finance records for a class
// @access  Private (Admin only)
router.post('/initialize', initializeMonthlyRecords);

// @route   POST /api/finance/mark-payment
// @desc    Mark payment for a student
// @access  Private (Admin only)
router.post('/mark-payment', markPayment);

module.exports = router;
