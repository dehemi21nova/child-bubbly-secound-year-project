const User = require('../models/User');
const Class = require('../models/Class');

async function resolveProfile(role, profile) {
    if (role !== 'student' || !Object.hasOwn(profile, 'classId')) return profile;
    if (!profile.classId) return { ...profile, class: '' };
    if (typeof profile.classId !== 'string') return null;
    const group = await Class.findOne({ classId: profile.classId, isActive: true }).select('name').lean();
    return group && { ...profile, class: group.name };
}

// Generate random password
const generateRandomPassword = () => require('node:crypto').randomBytes(12).toString('hex');

// Generate unique index number
const generateIndexNumber = async (role) => {
    const prefix = role === 'student' ? 'STU' : 'TT';
    let indexNo;
    let exists = true;
    
    while (exists) {
        const randomNum = Math.floor(Math.random() * 9000) + 1000; // 4 digit number
        indexNo = `${prefix}${randomNum}`;
        exists = await User.findByIndexNo(indexNo);
    }
    
    return indexNo;
};

// Create student or teacher (Admin only)
const createUser = async (req, res) => {
    try {
        const { 
            firstName, 
            lastName, 
            role, 
            email, 
            indexNo,
            password,
            dateOfBirth,
            profile,
            parentDetails 
        } = req.body;

        // Validate input
        if (!firstName || !lastName) {
            return res.status(400).json({
                success: false,
                message: 'First name and last name are required'
            });
        }

        // Default role to student if not specified
        const userRole = role || 'student';

        if (!['student', 'teacher'].includes(userRole)) {
            return res.status(400).json({
                success: false,
                message: 'Role must be either student or teacher'
            });
        }

        // Use provided indexNo and password, or generate them
        const userIndexNo = (indexNo ? String(indexNo).trim().toUpperCase() : null) || await generateIndexNumber(userRole);
        if (password !== undefined && password !== '' &&
            (typeof password !== 'string' || password.length < 4 || Buffer.byteLength(password, 'utf8') > 72)) {
            return res.status(400).json({ success: false, message: 'Password must be at least 4 characters and at most 72 UTF-8 bytes' });
        }
        const userPassword = password || generateRandomPassword();

        // Ensure provided indexNo (if any) is unique after normalization
        if (indexNo) {
            const existingIndex = await User.findByIndexNo(userIndexNo);
            if (existingIndex) {
                return res.status(400).json({
                    success: false,
                    message: 'Student ID already exists'
                });
            }
        }

        // Create user profile based on role
        const userProfile = await resolveProfile(userRole, profile || {});
        if (!userProfile) return res.status(400).json({success:false, message:'Unknown class'});
        
        // Create new user
        const newUser = new User({
            indexNo: userIndexNo,
            password: userPassword,
            email: email || undefined,
            firstName,
            lastName,
            dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
            role: userRole,
            createdBy: req.user.userId,
            profile: userProfile,
            parentDetails: parentDetails || undefined
        });

        await newUser.save();

        // Return user info with credentials
        const publicProfile = newUser.getPublicProfile();
        
        res.status(201).json({
            success: true,
            message: `${userRole.charAt(0).toUpperCase() + userRole.slice(1)} created successfully`,
            data: {
                user: publicProfile,
                indexNo: userIndexNo,
                tempPassword: userPassword // Return plain password for admin to share
            }
        });

    } catch (error) {
        console.error('Create user error:', error);
        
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
};

// Get all users (students and teachers)
const getAllUsers = async (req, res) => {
    try {
        const { role, page = 1, limit = 20 } = req.query;
        
        let filter = { 
            role: { $in: ['student', 'teacher'] },
            isActive: true  // Only return active users
        };
        if (role && ['student', 'teacher'].includes(role)) {
            filter.role = role;
        }

        const currentPage = Math.max(1, Number.parseInt(page, 10) || 1);
        const pageSize = Math.max(1, Number.parseInt(limit, 10) || 20);
        const skip = (currentPage - 1) * pageSize;
        
        const users = await User.find(filter)
            .select('-password')
            .populate('createdBy', 'firstName lastName')
            .skip(skip)
            .limit(pageSize)
            .sort({ createdAt: -1 });

        const total = await User.countDocuments(filter);

        res.status(200).json({
            success: true,
            data: {
                users,
                pagination: {
                    currentPage,
                    totalPages: Math.ceil(total / pageSize),
                    total,
                    hasNextPage: currentPage < Math.ceil(total / pageSize),
                    hasPrevPage: currentPage > 1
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
};

// Update user status (activate/deactivate)
const updateUserStatus = async (req, res) => {
    try {
        const { userId } = req.params;
        const { isActive } = req.body;

        if (typeof isActive !== 'boolean') {
            return res.status(400).json({
                success: false,
                message: 'isActive must be a boolean value'
            });
        }

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        if (user.role === 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Cannot modify admin user'
            });
        }

        user.isActive = isActive;
        await user.save();

        res.status(200).json({
            success: true,
            message: `User ${isActive ? 'activated' : 'deactivated'} successfully`,
            data: {
                user: user.getPublicProfile()
            }
        });

    } catch (error) {
        console.error('Update user status error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Update user data (Admin only)
const updateUser = async (req, res) => {
    try {
        const { userId } = req.params;
        const { 
            firstName, 
            lastName, 
            fullName,
            email, 
            indexNo,
            dateOfBirth,
            profile,
            parentDetails 
        } = req.body;

        // Find user by ID
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // If indexNo is being changed, check if it's already taken by another user
        if (indexNo && indexNo !== user.indexNo) {
            const existingUser = await User.findByIndexNo(indexNo);
            if (existingUser && existingUser._id.toString() !== userId) {
                return res.status(400).json({
                    success: false,
                    message: 'Student ID already exists'
                });
            }
            user.indexNo = indexNo;
        }

        // Update user fields
        if (firstName !== undefined) user.firstName = firstName;
        if (lastName !== undefined) user.lastName = lastName;
        if (fullName !== undefined) {
            user.fullName = fullName;

        }
        if (email) user.email = email;
        if (dateOfBirth) user.dateOfBirth = dateOfBirth;
        
        if (profile) {
            const changes = await resolveProfile(user.role, profile);
            if (!changes) return res.status(400).json({success:false, message:'Unknown class'});
            user.set('profile', changes, { merge: true });
        }
        if (parentDetails) {

            // Ensure we preserve existing parent data while updating new fields
            const currentParentDetails = user.parentDetails || {};
            user.parentDetails = {
                mother: {
                    ...currentParentDetails.mother,
                    ...parentDetails.mother
                },
                father: {
                    ...currentParentDetails.father,
                    ...parentDetails.father
                }
            };

        }

        user.updatedAt = new Date();

        // Save updated user
        await user.save();
        

        res.status(200).json({
            success: true,
            message: 'User updated successfully',
            data: {
                user: user.getPublicProfile()
            }
        });

    } catch (error) {
        console.error('Update user error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Get dashboard statistics
const getDashboardStats = async (req, res) => {
    try {
        const since = new Date();
        since.setDate(since.getDate() - 7);
        const [groups, totalClasses] = await Promise.all([
            User.aggregate([{ $group: {
                _id: { role: '$role', active: '$isActive', gender: '$profile.gender' },
                count: { $sum: 1 },
                recent: { $sum: { $cond: [{ $gte: ['$createdAt', since] }, 1, 0] } }
            }}]),
            Class.countDocuments({ isActive: true })
        ]);
        const count = (role, active, gender, field = 'count') => groups.reduce((sum, group) => {
            const key = group._id;
            if (key.active !== active || (role && key.role !== role) || (gender && key.gender !== gender)) return sum;
            return sum + group[field];
        }, 0);
        const totalStudents = count('student', true);
        const totalTeachers = count('teacher', true);

        res.status(200).json({
            success: true,
            data: {
                totalKids: totalStudents,
                totalStudents: totalStudents,
                totalBoys: count('student', true, 'male'),
                totalGirls: count('student', true, 'female'),
                totalTeachers,
                totalClasses,
                activeStudents: totalStudents,
                activeTeachers: totalTeachers,
                inactiveUsers: count(null, false),
                inactiveStudents: count('student', false),
                inactiveTeachers: count('teacher', false),
                recentRegistrations: {
                    students: count('student', true, null, 'recent'),
                    teachers: count('teacher', true, null, 'recent')
                }
            }
        });

    } catch (error) {
        console.error('Get dashboard stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Get admin profile
const getAdminProfile = async (req, res) => {
    try {
        const admin = await User.findById(req.user.userId).select('-password');
        
        if (!admin || admin.role !== 'admin') {
            return res.status(404).json({
                success: false,
                message: 'Admin not found'
            });
        }

        res.json({
            success: true,
            data: {
                id: admin._id,
                firstName: admin.firstName,
                lastName: admin.lastName,
                email: admin.email,
                displayName: admin.displayName,
                profilePicture: admin.profilePicture,
                lastLogin: admin.lastLogin,
                createdAt: admin.createdAt
            }
        });

    } catch (error) {
        console.error('Get admin profile error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Update admin profile
const updateAdminProfile = async (req, res) => {
    try {
        const { firstName, lastName, email, displayName, profilePicture } = req.body;
        const adminId = req.user.userId;

        // Find the admin
        const admin = await User.findById(adminId);
        if (!admin || admin.role !== 'admin') {
            return res.status(404).json({
                success: false,
                message: 'Admin not found'
            });
        }

        // Update fields if provided
        if (firstName) admin.firstName = firstName;
        if (lastName) admin.lastName = lastName;
        if (email) admin.email = email;
        if (displayName !== undefined) admin.displayName = displayName;
        if (profilePicture !== undefined) admin.profilePicture = profilePicture;

        await admin.save();

        res.json({
            success: true,
            message: 'Profile updated successfully',
            data: {
                id: admin._id,
                firstName: admin.firstName,
                lastName: admin.lastName,
                email: admin.email,
                displayName: admin.displayName,
                profilePicture: admin.profilePicture,
                lastLogin: admin.lastLogin,
                createdAt: admin.createdAt
            }
        });

    } catch (error) {
        console.error('Update admin profile error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

module.exports = {
    createUser,
    getAllUsers,
    updateUserStatus,
    updateUser,
    getDashboardStats,
    getAdminProfile,
    updateAdminProfile
};