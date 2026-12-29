const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const ChatRoom = require('../models/ChatRoom');
const Message = require('../models/Message');
const User = require('../models/User');
const ClassModel = require('../models/Class');

router.use(authMiddleware);

router.get('/rooms', async (req, res) => {
    try {
        const userId = req.user.userId;

        const rooms = await ChatRoom.find({
            members: userId,
            isActive: true
        })
            .sort({ lastMessageAt: -1, updatedAt: -1 })
            .populate({
                path: 'members',
                select: 'firstName lastName role profile.class profile.subject indexNo email profilePicture profile.avatar'
            })
            .populate({
                path: 'classId',
                select: 'name teacher teacherEmail'
            });

        res.status(200).json({
            success: true,
            data: rooms
        });
    } catch (error) {
        console.error('Get chat rooms error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

router.get('/search-users', async (req, res) => {
    try {
        const { q, role: requestedRole } = req.query;
        const requesterRole = req.user.role;

        if (!q || typeof q !== 'string' || !q.trim()) {
            return res.status(200).json({
                success: true,
                data: []
            });
        }

        let targetRoles = [];
        if (requesterRole === 'student') {
            // Students can chat with teachers and other students
            if (requestedRole && ['student', 'teacher'].includes(requestedRole)) {
                targetRoles = [requestedRole];
            } else {
                targetRoles = ['teacher', 'student'];
            }
        } else if (requesterRole === 'teacher') {
            // Teachers can chat with students and other teachers
            if (requestedRole && ['student', 'teacher'].includes(requestedRole)) {
                targetRoles = [requestedRole];
            } else {
                targetRoles = ['student', 'teacher'];
            }
        } else if (requesterRole === 'admin') {
            // Admins can chat with everyone
            if (requestedRole && ['student', 'teacher', 'admin'].includes(requestedRole)) {
                targetRoles = [requestedRole];
            } else {
                targetRoles = ['student', 'teacher', 'admin'];
            }
        }

        const searchTerm = q.trim();
        const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const baseRegex = new RegExp(escapeRegex(searchTerm), 'i');

        const filter = { 
            isActive: true,
            _id: { $ne: req.user.userId } // Exclude the requester from search results
        };
        if (targetRoles && targetRoles.length > 0) {
            filter.role = { $in: targetRoles };
        }

        const orConditions = [
            { firstName: baseRegex },
            { lastName: baseRegex },
            { email: baseRegex }
        ];

        if (searchTerm.length >= 2) {
            const indexRegex = new RegExp(escapeRegex(searchTerm.toUpperCase()), 'i');
            orConditions.push({ indexNo: indexRegex });
        }

        const users = await User.find({
            ...filter,
            $or: orConditions
        })
            .select('firstName lastName role indexNo email profile.class profile.subject')
            .sort({ firstName: 1, lastName: 1 })
            .limit(20);

        res.status(200).json({
            success: true,
            data: users
        });
    } catch (error) {
        console.error('Chat search users error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

router.get('/rooms/:roomId/messages', async (req, res) => {
    try {
        const userId = req.user.userId;
        const { roomId } = req.params;
        const { limit = 50, before } = req.query;

        const room = await ChatRoom.findById(roomId);
        if (!room || !room.isActive) {
            return res.status(404).json({
                success: false,
                message: 'Chat room not found'
            });
        }

        const isMember = room.members.some(m => m.toString() === userId.toString());
        if (!isMember) {
            return res.status(403).json({
                success: false,
                message: 'Access denied to this chat room'
            });
        }

        const query = { room: roomId };
        if (before) {
            const beforeDate = new Date(before);
            if (!isNaN(beforeDate.getTime())) {
                query.createdAt = { $lt: beforeDate };
            }
        }

        const lim = Math.max(1, Math.min(parseInt(limit, 10) || 50, 100));

        const messages = await Message.find(query)
            .sort({ createdAt: -1 })
            .limit(lim)
            .populate({
                path: 'sender',
                select: 'firstName lastName role indexNo email profilePicture profile.avatar'
            });

        res.status(200).json({
            success: true,
            data: messages.reverse()
        });
    } catch (error) {
        console.error('Get chat messages error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Create a new message in a room (fallback for clients without socket connection)
router.post('/rooms/:roomId/messages', async (req, res) => {
    try {
        const userId = req.user.userId;
        const { roomId } = req.params;
        const { content } = req.body;

        if (typeof content !== "string" || !content.trim() || content.length > 4000) {
            return res.status(400).json({ success: false, message: 'Content is required' });
        }

        const room = await ChatRoom.findById(roomId);
        if (!room || !room.isActive) {
            return res.status(404).json({ success: false, message: 'Chat room not found' });
        }

        const isMember = room.members.some(m => m.toString() === userId.toString());
        if (!isMember) {
            return res.status(403).json({ success: false, message: 'Access denied to this chat room' });
        }

        const message = await Message.create({
            room: roomId,
            sender: userId,
            content: String(content).trim(),
            readBy: [userId]
        });

        room.lastMessageAt = new Date();
        await room.save();

        const populatedMessage = await message.populate({
            path: 'sender',
            select: 'firstName lastName role indexNo email'
        });

        res.status(200).json({ success: true, data: populatedMessage });
    } catch (error) {
        console.error('Create message error:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});

router.post('/direct', async (req, res) => {
    try {
        const userId = req.user.userId;
        const { userId: targetUserId } = req.body;

        if (!targetUserId) {
            return res.status(400).json({
                success: false,
                message: 'Target userId is required'
            });
        }

        if (targetUserId === userId.toString()) {
            return res.status(400).json({
                success: false,
                message: 'Cannot create direct chat with yourself'
            });
        }

        const targetUser = await User.findById(targetUserId);
        if (!targetUser || !targetUser.isActive) {
            return res.status(404).json({
                success: false,
                message: 'Target user not found or inactive'
            });
        }

        let room = await ChatRoom.findOne({
            type: 'direct',
            members: { $all: [userId, targetUserId] },
            isActive: true
        });

        if (!room) {
            room = await ChatRoom.create({
                type: 'direct',
                name: null,
                members: [userId, targetUserId],
                createdBy: userId,
                lastMessageAt: new Date()
            });
        }

        res.status(200).json({
            success: true,
            data: room
        });
    } catch (error) {
        console.error('Create direct chat error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

router.get('/class-rooms', async (req, res) => {
    try {
        const {userId, role} = req.user;
        if (!['student','teacher'].includes(role)) return res.json({success:true,data:[]});
        const user = await User.findById(userId).select('profile.class email indexNo').lean();
        if (!user) return res.status(404).json({success:false,message:'User not found'});

        let filter;
        if (role === 'student') {
            if (!user.profile?.class) return res.json({success:true,data:[]});
            filter = {name:user.profile.class};
        } else {
            const conditions = [{teacherIndexNo:user.indexNo}];
            if (user.email) conditions.push({teacherIndexNo:{$in:[null,'']},teacherEmail:user.email});
            filter = {$or:conditions};
        }
        const classes = await ClassModel.find({...filter,isActive:true}).lean();
        const rooms = await Promise.all(classes.map(async group => {
            const roster = [{role:'student','profile.class':group.name}];
            if (group.teacherIndexNo) roster.push({role:'teacher',indexNo:group.teacherIndexNo});
            else if (group.teacherEmail) roster.push({role:'teacher',email:group.teacherEmail});
            const users = await User.find({isActive:true,$or:roster}).select('role').lean();
            const members = users.map(member => member._id);
            const creator = users.find(member => member.role === 'teacher');
            const query = {type:'group',classId:group._id,isActive:true};
            let room = await ChatRoom.findOne(query);
            if (!room) {
                room = await ChatRoom.create({...query, name:group.name + ' Class Group',
                    members, createdBy:creator?._id || userId});
            } else {
                const current = new Set(room.members.map(String));
                if (current.size !== members.length || members.some(id => !current.has(String(id)))) {
                    room.members = members;
                    await room.save();
                }
            }
            return room;
        }));
        await ChatRoom.populate(rooms, [
            {path:'members', select:'firstName lastName role profile.class profile.subject indexNo email'},
            {path:'classId', select:'name teacher teacherEmail'}
        ]);
        return res.json({success:true,data:rooms});
    } catch (error) {
        console.error('Get class chat rooms error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

router.delete('/messages/:messageId', async (req, res) => {
    try {
        const userId = req.user.userId;
        const { messageId } = req.params;

        const message = await Message.findById(messageId);
        if (!message) {
            return res.status(404).json({
                success: false,
                message: 'Message not found'
            });
        }

        // Only sender can delete their message
        if (message.sender.toString() !== userId.toString()) {
            return res.status(403).json({
                success: false,
                message: 'You can only delete your own messages'
            });
        }

        const roomId = message.room;
        await Message.findByIdAndDelete(messageId);

        res.status(200).json({
            success: true,
            message: 'Message deleted',
            data: { messageId, roomId }
        });
    } catch (error) {
        console.error('Delete message error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

module.exports = router;
