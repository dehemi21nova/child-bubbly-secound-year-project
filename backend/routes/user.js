const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

// @route   GET /api/user/profile
// @desc    Get user profile
// @access  Private
router.get('/profile', authMiddleware, async (req, res) => {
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
        console.error('Get user profile error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// @route   PUT /api/user/profile
// @desc    Update user profile
// @access  Private
router.put('/profile', authMiddleware, async (req, res) => {
    try {
        const { firstName, lastName, email, profile } = req.body;
        
        const user = await User.findById(req.user.userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Update fields if provided
        if (firstName !== undefined) user.firstName = firstName;
        if (lastName !== undefined) user.lastName = lastName;
        if (email !== undefined) user.email = email;
        if (profile !== undefined) {
            for (const key of ['nickname','avatar','phoneNumber','address','interests']) {
                if (profile && Object.hasOwn(profile,key)) user.profile[key] = profile[key];
            }
        }

        await user.save();

        res.status(200).json({
            success: true,
            message: 'Profile updated successfully',
            data: {
                user: user.getPublicProfile()
            }
        });

    } catch (error) {
        console.error('Update profile error:', error);
        
        if (error.name === 'ValidationError') {
            const errors = Object.values(error.errors).map(err => err.message);
            return res.status(400).json({
                success: false,
                message: 'Validation error',
                errors
            });
        }

        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// @route   GET /api/user/all
// @desc    Get all users (Admin only)
// @access  Private (Admin)
router.get('/all', authMiddleware, roleMiddleware(['admin']), async (req, res) => {
    try {
        const pageInput = req.query.page ?? '1';
        const limitInput = req.query.limit ?? '10';
        const page = Number(pageInput);
        const limit = Number(limitInput);
        if (typeof pageInput !== 'string' || typeof limitInput !== 'string' ||
            !/^\d+$/.test(pageInput) || !/^\d+$/.test(limitInput) ||
            !Number.isSafeInteger(page) || page < 1 || page > 100000 ||
            !Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
            return res.status(400).json({ success: false, message: 'Page must be 1–100000 and limit 1–100.' });
        }
        const skip = (page - 1) * limit;

        const users = await User.find({})
            .select('-password -passwordResetToken -passwordResetExpires')
            .lean()
            .skip(skip)
            .limit(limit)
            .sort({ createdAt: -1, _id: -1 });

        const total = await User.countDocuments({});

        res.status(200).json({
            success: true,
            data: {
                users,
                pagination: {
                    currentPage: page,
                    totalPages: Math.ceil(total / limit),
                    totalUsers: total,
                    hasNextPage: page < Math.ceil(total / limit),
                    hasPrevPage: page > 1
                }
            }
        });

    } catch (error) {
        console.error('Get all users error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

module.exports = router;