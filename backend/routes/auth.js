const express = require('express');
const router = express.Router();
const { login, logout, getProfile, verify, changePassword, skipPasswordChange, forgotPassword, resetPassword, verifyResetToken } = require('../controllers/authController');
const { authMiddleware } = require('../middleware/auth');
const { createAuthRateLimiter } = require('../middleware/authRateLimit');

const loginLimit = createAuthRateLimiter();
const recoveryLimit = createAuthRateLimiter();
const demoRecoveryEnabled = () => process.env.NODE_ENV === 'development' && process.env.LOCAL_DEMO === 'true';
const requireDemoRecovery = (req, res, next) => {
    if (!demoRecoveryEnabled()) {
        return res.status(403).json({ success: false, message: 'Contact the school administrator for password recovery.' });
    }
    next();
};

// School accounts are provisioned by administrators.
router.post('/login', loginLimit, login);
router.get('/recovery', (req, res) => res.json({ demoEnabled: demoRecoveryEnabled() }));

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
router.post('/forgot-password', requireDemoRecovery, recoveryLimit, forgotPassword);

// @route   POST /api/auth/verify-reset-token
// @desc    Verify if reset token is valid
// @access  Public
router.post('/verify-reset-token', requireDemoRecovery, recoveryLimit, verifyResetToken);

// @route   POST /api/auth/reset-password
// @desc    Reset password with valid token
// @access  Public
router.post('/reset-password', requireDemoRecovery, recoveryLimit, resetPassword);

module.exports = router;