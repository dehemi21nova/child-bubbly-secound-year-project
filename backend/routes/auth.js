const express = require('express');
const router = express.Router();
const { login, logout, getProfile, verify, changePassword, skipPasswordChange, forgotPassword, resetPassword, verifyResetToken } = require('../controllers/authController');
const { authMiddleware } = require('../middleware/auth');

// School accounts are provisioned by administrators.
router.post('/login', login);

// @route   POST /api/auth/logout
// @desc    Logout user
// @access  Private
router.post('/logout', authMiddleware, logout);

// @route   GET /api/auth/profile
// @desc    Get current user profile
// @access  Private
router.get('/profile', authMiddleware, getProfile);

// @route   GET /api/auth/verify
// @desc    Verify JWT token
// @access  Public
router.get('/verify', verify);

// @route   POST /api/auth/change-password
// @desc    Change user password
// @access  Private
router.post('/change-password', authMiddleware, changePassword);

// @route   POST /api/auth/skip-password-change
// @desc    Skip password change for first login
// @access  Private
router.post('/skip-password-change', authMiddleware, skipPasswordChange);

// @route   POST /api/auth/forgot-password
// @desc    Request password reset (generates reset token)
// @access  Public
router.post('/forgot-password', (req,res,next) => {
    if (!process.env.LOCAL_DEMO) return res.status(503).json({success:false,message:'Contact the school administrator for password recovery.'});
    return forgotPassword(req,res,next);
});

// @route   POST /api/auth/verify-reset-token
// @desc    Verify if reset token is valid
// @access  Public
router.post('/verify-reset-token', verifyResetToken);

// @route   POST /api/auth/reset-password
// @desc    Reset password with valid token
// @access  Public
router.post('/reset-password', resetPassword);

module.exports = router;