const User = require('../models/User');
const jwt = require('jsonwebtoken');
const { verifySessionToken, readBearerToken } = require('../utils/sessionToken');

// Generate JWT Token
const generateToken = (userId) => {
    return jwt.sign(
        { userId: String(userId) },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRE || '7d' }
    );
};

// Login user (admin, student, or teacher)
const login = async (req, res) => {
    try {

        const { identifier, password } = req.body || {}; // identifier can be email or indexNo

        // Validate input
        if (typeof identifier !== 'string' || !identifier.trim() || identifier.trim().length > 254 || typeof password !== 'string' || !password || password.length > 1024) {

            return res.status(400).json({
                success: false,
                message: 'Login credentials are required'
            });
        }

        let user;
        
        // Normalize identifier
        const normalizedIdentifier = String(identifier).trim();
        // Check if identifier looks like an email (for admin)
        if (normalizedIdentifier.includes('@')) {

            user = await User.findByEmail(normalizedIdentifier);
        } else {

            user = await User.findByIndexNo(normalizedIdentifier);
        }

        if (!user) {

            return res.status(401).json({
                success: false,
                message: 'Invalid login credentials'
            });
        }

        // Check if user is active
        if (!user.isActive) {
            return res.status(401).json({ success: false, message: 'Invalid login credentials' });
        }

        // Verify password
        const isPasswordValid = await user.comparePassword(password);

        if (!isPasswordValid) {

            return res.status(401).json({
                success: false,
                message: 'Invalid login credentials'
            });
        }

        // Check if this is first login
        const isFirstLogin = user.isFirstLogin;
        
        // Remove role auto-mutation; trust stored role only
        
        // Update last login and role via targeted update to avoid running full validation
        // (some user documents may miss fields required by validation for non-admins)
        try {
            const updateFields = { lastLogin: new Date() };
            await User.findByIdAndUpdate(user._id, updateFields, { runValidators: false });

        } catch (uErr) {
            console.error('❌ Failed to update lastLogin/role via direct update:', uErr);
            // continue without blocking login — don't throw to the client as 500 for this minor update
        }

        // Generate token
        const token = generateToken(user._id);

        // Determine redirect URL based on role
        let redirectUrl = '/dashboard'; // default
        switch (user.role) {
            case 'admin':
                redirectUrl = '/admin-dashboard';
                break;
            case 'teacher':
                redirectUrl = '/teacher-dashboard'; // Dedicated teacher dashboard
                break;
            case 'student':
                // Open the student dashboard
                redirectUrl = '/student-dashboard';
                break;
        }

        res.cookie('bubblyMedia', token, {
            path:'/uploads', httpOnly:true, sameSite:'strict', secure:process.env.NODE_ENV === 'production'
        });
        res.status(200).json({
            success: true,
            message: 'Login successful',
            data: {
                token,
                user: user.getPublicProfile(),
                redirectUrl,
                isFirstLogin: isFirstLogin // Include first login status
            }
        });

    } catch (error) {
        console.error('❌ Login error details:', error);
        console.error('❌ Error stack:', error.stack);
        const isDev = process.env.NODE_ENV === 'development';
        res.status(500).json({
            success: false,
            message: isDev ? `Internal server error: ${error.message}` : 'Internal server error'
        });
    }
};

// Logout user (client-side token removal)
const logout = async (req, res) => {
    res.clearCookie('bubblyMedia', {path:'/uploads'});
    try {
        res.status(200).json({
            success: true,
            message: 'Logout successful'
        });
    } catch (error) {
        console.error('Logout error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Get current user profile
const getProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user.userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.status(200).json({
            success: true,
            data: {
                user: user.getPublicProfile()
            }
        });

    } catch (error) {
        console.error('Get profile error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Verify JWT token
const verify = async (req, res) => {
    try {
        const token = readBearerToken(req.header('Authorization'));
        
        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'No token provided'
            });
        }

        const decoded = verifySessionToken(token);
        const user = await User.findById(decoded.userId).select('email firstName lastName indexNo role createdAt isActive').lean();
        
        if (!user || !user.isActive) {
            return res.status(401).json({
                success: false,
                message: 'Invalid token or user not found'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Token verified',
            user: {
                id: user._id,
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName,
                indexNo: user.indexNo,
                role: user.role,
                createdAt: user.createdAt
            }
        });

    } catch (error) {
        if (['JsonWebTokenError', 'NotBeforeError'].includes(error.name)) {
            return res.status(401).json({
                success: false,
                message: 'Invalid token'
            });
        } else if (error.name === 'TokenExpiredError') {
            return res.status(401).json({
                success: false,
                message: 'Token expired'
            });
        }
        console.error('Token verification error:', error);
        res.status(500).json({
            success: false,
            message: 'Token verification failed'
        });
    }
};

// Change password
const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body || {};
        const userId = req.user.userId;

        // Validate input
        if (typeof newPassword !== 'string' || !newPassword) {
            return res.status(400).json({
                success: false,
                message: 'New password is required'
            });
        }

        if (newPassword.length < 4 || Buffer.byteLength(newPassword, 'utf8') > 72) {
            return res.status(400).json({
                success: false,
                message: 'New password must be at least 4 characters and at most 72 UTF-8 bytes'
            });
        }

        // Find user
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // For first login users, they might not need to provide current password
        if (currentPassword) {
            if (typeof currentPassword !== 'string' || currentPassword.length > 1024) {
                return res.status(400).json({ success: false, message: 'Invalid current password' });
            }
            // Verify current password only if provided
            const isCurrentPasswordValid = await user.comparePassword(currentPassword);
            if (!isCurrentPasswordValid) {
                return res.status(401).json({
                    success: false,
                    message: 'Current password is incorrect'
                });
            }
        } else if (!user.isFirstLogin) {
            // If not first login and no current password provided, require it
            return res.status(400).json({
                success: false,
                message: 'Current password is required'
            });
        }

        // Update password
        user.password = newPassword;
        user.passwordChangeRequired = false;
        user.isFirstLogin = false; // Mark as no longer first login
        await user.save();

        res.status(200).json({
            success: true,
            message: 'Password changed successfully'
        });

    } catch (error) {
        console.error('Change password error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Skip password change for first login
const skipPasswordChange = async (req, res) => {
    try {
        const userId = req.user.userId;
        
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Mark that password change was skipped and no longer first login
        user.passwordChangeRequired = false;
        user.isFirstLogin = false;
        await user.save();

        res.status(200).json({
            success: true,
            message: 'Password change skipped'
        });

    } catch (error) {
        console.error('Skip password change error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Forgot password - generate reset token
const forgotPassword = async (req, res) => {
    try {

        const { identifier } = req.body || {}; // email or indexNo

        if (typeof identifier !== 'string' || !identifier.trim() || identifier.trim().length > 254) {

            return res.status(400).json({
                success: false,
                message: 'Email or index number is required'
            });
        }

        // Find user by email or indexNo
        let user;
        const normalizedIdentifier = String(identifier).trim();
        
        if (normalizedIdentifier.includes('@')) {

            user = await User.findByEmail(normalizedIdentifier);
        } else {

            user = await User.findByIndexNo(normalizedIdentifier);
        }

        if (!user) {

            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Generate reset token
        const resetToken = user.generatePasswordResetToken();

        await user.save();

        res.status(200).json({
            success: true,
            message: 'Local demo reset token generated. No email has been sent.',
            resetToken
        });

    } catch (error) {
        console.error('❌ Forgot password error:', error);
        console.error('❌ Error stack:', error.stack);
        res.status(500).json({
            success: false,
            message: 'Error processing password reset request'
        });
    }
};

// Reset password - verify token and set new password
const resetPassword = async (req, res) => {
    try {

        const { token, newPassword, confirmPassword } = req.body || {};

        // Validation checks
        if (typeof token !== 'string' || !/^[a-f0-9]{64}$/i.test(token)) {

            return res.status(400).json({
                success: false,
                message: 'Reset token is required'
            });
        }

        if (typeof newPassword !== 'string' || !newPassword) {

            return res.status(400).json({
                success: false,
                message: 'New password is required'
            });
        }

        if (!confirmPassword) {

            return res.status(400).json({
                success: false,
                message: 'Confirm password is required'
            });
        }

        if (newPassword !== confirmPassword) {

            return res.status(400).json({
                success: false,
                message: 'Passwords do not match'
            });
        }

        if (newPassword.length < 4 || Buffer.byteLength(newPassword, 'utf8') > 72) {

            return res.status(400).json({
                success: false,
                message: 'Password must be at least 4 characters and at most 72 UTF-8 bytes'
            });
        }

        // Hash the token to find user
        const crypto = require('crypto');
        const hashedToken = crypto
            .createHash('sha256')
            .update(token)
            .digest('hex');

        const user = await User.findOne({
            passwordResetToken: hashedToken,
            passwordResetExpires: { $gt: new Date() }
        });

        if (!user) {

            return res.status(400).json({
                success: false,
                message: 'Invalid or expired reset token'
            });
        }

        // Update password
        user.password = newPassword;
        user.clearPasswordResetToken();
        
        await user.save();

        res.status(200).json({
            success: true,
            message: 'Password reset successful. You can now login with your new password.'
        });

    } catch (error) {
        console.error('❌ Reset password error:', error.message);
        console.error('❌ Stack:', error.stack);
        res.status(500).json({
            success: false,
            message: 'Error resetting password'
        });
    }
};

// Verify reset token
const verifyResetToken = async (req, res) => {
    try {
        const { token } = req.body || {};

        if (typeof token !== 'string' || !/^[a-f0-9]{64}$/i.test(token)) {
            return res.status(400).json({
                success: false,
                message: 'Reset token is required'
            });
        }

        const crypto = require('crypto');
        const hashedToken = crypto
            .createHash('sha256')
            .update(token)
            .digest('hex');

        const user = await User.findOne({
            passwordResetToken: hashedToken,
            passwordResetExpires: { $gt: new Date() }
        });

        if (!user) {
            return res.status(400).json({
                success: false,
                message: 'Invalid or expired reset token'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Reset token is valid'
        });

    } catch (error) {
        console.error('Verify reset token error:', error);
        res.status(500).json({
            success: false,
            message: 'Error verifying reset token'
        });
    }
};

module.exports = {
    login,
    logout,
    getProfile,
    verify,
    changePassword,
    skipPasswordChange,
    forgotPassword,
    resetPassword,
    verifyResetToken
};