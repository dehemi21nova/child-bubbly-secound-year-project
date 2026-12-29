const jwt = require('jsonwebtoken');
const User = require('../models/User');

const authMiddleware = async (req, res, next) => {
    try {
        // Get token from header
        const authHeader = req.header('Authorization');
        
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                success: false,
                message: 'Access denied. No token provided or invalid format.'
            });
        }

        const token = authHeader.substring(7); // Remove 'Bearer ' prefix

        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        // Check if user still exists
        const user = await User.findById(decoded.userId).select('isActive role indexNo').lean();
        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Token is no longer valid. User not found.'
            });
        }

        // Check if user is active
        if (!user.isActive) {
            return res.status(401).json({
                success: false,
                message: 'Account is deactivated.'
            });
        }

        // Add user info to request
        req.user = {
            userId: decoded.userId,
            id: decoded.userId,
            _id: user._id,
            indexNo: user.indexNo,
            role: user.role
        };

        next();

    } catch (error) {

        
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({
                success: false,
                message: 'Invalid token.'
            });
        }
        
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({
                success: false,
                message: 'Token expired. Please login again.'
            });
        }

        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Middleware to check if user has specific role
const roleMiddleware = (roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: 'Authentication required.'
            });
        }

        if (!roles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Insufficient permissions.'
            });
        }

        next();
    };
};

// Middleware to check if user is admin
const adminMiddleware = roleMiddleware(['admin']);

// Middleware to check if teacher has access to the requested class
const teacherClassAccessMiddleware = async (req, res, next) => {
    try {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: 'Authentication required.'
            });
        }

        // Admin has access to all classes
        if (req.user.role === 'admin') {
            return next();
        }

        // If not admin or teacher, deny access
        if (req.user.role !== 'teacher') {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Only teachers and admins can access attendance.'
            });
        }

        // For teachers, validate they have access to the requested class
        const Class = require('../models/Class');
        const teacherClass = await Class.findOne({teacherIndexNo:req.user.indexNo,isActive:true}).select('name').lean();
        if (!teacherClass) {
            return res.status(404).json({
                success: false,
                message: 'Teacher class not found.'
            });
        }

        // Check if request includes a classId parameter (in query, body, or params)
        const requested = [req.query.classId, req.body?.classId, req.params.classId];
        if (requested.some(id => id != null && id !== String(teacherClass._id))) {
            return res.status(403).json({
                success: false,
                message: 'Access denied. You can only access your assigned class.'
            });
        }

        // Add teacher's class info to request for use in controllers
        req.teacherClass = {
            _id: teacherClass._id,
            name: teacherClass.name
        };

        next();

    } catch (error) {
        console.error('Teacher class access middleware error:', error);
        res.status(500).json({
            success: false,
            message: 'Error validating class access'
        });
    }
};

module.exports = {
    authMiddleware,
    roleMiddleware,
    adminMiddleware,
    teacherClassAccessMiddleware
};