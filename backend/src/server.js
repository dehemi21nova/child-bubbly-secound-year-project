const express = require('express');
const compression = require('compression');
const dotenv = require('dotenv');
const path = require('path');
const { Server } = require('socket.io');
const { verifySessionToken } = require('../utils/sessionToken');

process.chdir(path.resolve(__dirname, '..'));
dotenv.config();
const {directory: uploadDir} = require('../middleware/uploads');
require('node:fs').mkdirSync(uploadDir, {recursive:true});
if (process.argv.includes('--production')) process.env.NODE_ENV = 'production';

if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is required. Configure backend/.env');
}

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw Error('Set a random JWT_SECRET of at least 32 characters');
}
// Import database connection
const {connectDB, closeDB} = require('../config/database');

// Import routes
const authRoutes = require('../routes/auth');
const userRoutes = require('../routes/user');
const adminRoutes = require('../routes/admin');
const classRoutes = require('../routes/classes');
const studentRoutes = require('../routes/student');
const teacherRoutes = require('../routes/teacher');
const mediaRoutes = require('../routes/media');
const eventRoutes = require('../routes/events');
const mealRoutes = require('../routes/meals');
const chatRoutes = require('../routes/chat');
const attendanceRoutes = require('../routes/attendance');
const teacherAttendanceRoutes = require('../routes/teacherAttendance');
const lmsRoutes = require('../routes/lms');
const lessonPlanRoutes = require('../routes/lessonPlans');
const financeRoutes = require('../routes/finance');

// Import models
const User = require('../models/User');
const ChatRoom = require('../models/ChatRoom');
const Message = require('../models/Message');


const app = express();
const PORT = process.env.PORT || 5000;

app.disable('x-powered-by');
app.use(compression());
app.use((req,res,next) => {
    res.set('X-Content-Type-Options','nosniff');
    res.set('Referrer-Policy','same-origin');
    res.set('X-Frame-Options','SAMEORIGIN');
    res.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
    if(req.path === '/api' || req.path.startsWith('/api/')) res.set('Cache-Control','no-store');
    next();
});
app.use(express.json({limit:'10mb'}));
app.use(express.urlencoded({extended:true,limit:'10mb'}));
app.use('/uploads', (req,res,next) => {
    const cookie = (req.headers.cookie || '').match(/(?:^|; *)bubblyMedia=([a-zA-Z0-9_.-]+)/);
    if (cookie && !req.headers.authorization) req.headers.authorization = 'Bearer ' + cookie[1];
    res.set('Cache-Control','private, no-store');
    res.set('Content-Security-Policy', "default-src 'none'; sandbox");
    next();
});
// Retire historical root and asset-path service worker registrations.
app.get(['/sw.js', '/assets/js/sw.js'], (req, res) => {
    res.set('Cache-Control', 'no-store');
    res.set('Service-Worker-Allowed', '/');
    res.sendFile(path.join(__dirname, '../../frontend/assets/js/sw.js'));
});
app.use(express.static(path.join(__dirname, '../../frontend')));

// Serve Images folder
app.use('/Images', express.static(path.join(__dirname, '../../Images')));

// Serve uploads folder for profile pictures and other uploads
app.use('/uploads', require('../middleware/auth').authMiddleware, express.static(uploadDir));

// API routes
console.log('🔧 Mounting API routes...');
app.use('/api', (req, res, next) => {
    // Avoid returning internal exception messages from legacy controllers.
    const send = res.json.bind(res);
    res.json = body => {
        if (res.statusCode >= 500 && process.env.NODE_ENV === 'production')
            return send({success:false, message:'Service unavailable'});
        return send(body);
    };
    next();
});
app.use('/api/auth', authRoutes);
app.use('/api/user', userRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/classes', classRoutes);
app.use('/api/student', studentRoutes);
app.use('/api/teacher', teacherRoutes);
app.use('/api/media', mediaRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/meals', mealRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/teacher-attendance', teacherAttendanceRoutes);
app.use('/api/lms', lmsRoutes);
app.use('/api/lesson-plans', lessonPlanRoutes);
app.use('/api/finance', financeRoutes);
console.log('✅ API routes mounted successfully');

// Health check endpoint
app.get('/api/health', (req, res) => {
    const ready = User.db.readyState === 1;
    res.status(ready ? 200 : 503).json({
        success: ready,
        message: ready ? 'Server is running' : 'Database unavailable',
        timestamp: new Date().toISOString()
    });
});

// Dashboard routes - serve specific HTML files
app.get('/admin-dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, '../../frontend/admin-dashboard.html'));
});

app.get('/teacher-dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, '../../frontend/teacher-dashboard.html'));
});

app.get(['/student-dashboard', '/student-dashboard-react'], (req, res) => {
    res.redirect(302, '/student-dashboard.html');
});

app.get('/event-activity-management', (req, res) => {
    res.sendFile(path.join(__dirname, '../../frontend/pages/admin/event-activity-management.html'));
});

app.get('/meal-management', (req, res) => {
    res.sendFile(path.join(__dirname, '../../frontend/pages/admin/meal-management.html'));
});

app.use('/api', (req,res) => res.status(404).json({success:false,message:'API endpoint not found'}));
app.use((err,req,res,next) => {
    if (res.headersSent) return next(err);
    if (err.name === 'MulterError') {
        return res.status(err.code === 'LIMIT_FILE_SIZE' ? 413 : 400).json({success:false, message:'Invalid file upload or size'});
    }
    const status = err.status === 413 ? 413 : err.status === 400 ? 400 : 500;
    res.status(status).json({success:false,message:status === 500 ? 'Server error' : 'Invalid request body or size'});
});

// Start server with automatic port retry if the desired port is in use
const startServer = (initialPort, maxRetries = 10) => {
    let currentPort = Number(initialPort) || 5000;
    let attempt = 0;

    const tryListen = () => {
        const server = app.listen(currentPort, process.env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1', () => {
            console.log(`Server is running on port ${currentPort}`);
            console.log(`Frontend served at: http://127.0.0.1:${currentPort}`);
            console.log(`API available at: http://127.0.0.1:${currentPort}/api`);

            const io = new Server(server);
            const stop = async () => {
                io.close();
                server.close();
                await closeDB();
                process.exit(0);
            };
            process.once('SIGINT', stop);
            process.once('SIGTERM', stop);
            io.use(async (socket, next) => {
                try {
                    const auth = socket.handshake.auth || {};
                    let token = auth.token;

                    if (!token && socket.handshake.headers && socket.handshake.headers.authorization) {
                        const header = socket.handshake.headers.authorization;
                        if (typeof header === 'string' && header.startsWith('Bearer ')) {
                            token = header.substring(7);
                        }
                    }

                    if (!token) {
                        return next(new Error('Authentication error: No token provided'));
                    }

                    const decoded = verifySessionToken(token);
                    const user = await User.findById(decoded.userId).select('isActive firstName lastName role indexNo').lean();

                    if (!user || !user.isActive) {
                        return next(new Error('Authentication error: User not found or inactive'));
                    }

                    socket.data.expiresAt = decoded.exp * 1000;
                    socket.user = {
                        id: user._id.toString(),
                        role: user.role,
                        indexNo: user.indexNo,
                        firstName: user.firstName,
                        lastName: user.lastName
                    };

                    next();
                } catch (err) {
                    console.error('Socket auth error:', err);
                    next(new Error('Authentication error'));
                }
            });

            io.on('connection', (socket) => {
                socket.join(socket.user.id);
                // Stop incoming and outgoing traffic at token expiry, even for idle clients.
                let expiryTimer;
                function checkExpiry() {
                    const remaining = socket.data.expiresAt - Date.now();
                    if (!(remaining > 0)) return socket.disconnect(true);
                    expiryTimer = setTimeout(checkExpiry, Math.min(remaining, 2147483647));
                }
                socket.once('disconnect', () => clearTimeout(expiryTimer));
                checkExpiry();

                socket.on('joinRoom', async (payload) => {
                    try {
                        const { roomId } = payload || {};
                        if (!roomId) return;

                        if (await ChatRoom.exists({_id:roomId, isActive:true, members:socket.user.id})) {
                            socket.join(roomId);
                        }
                    } catch (err) {
                        console.error('joinRoom error:', err);
                    }
                });

                socket.on('leaveRoom', (roomId) => {
                    try {
                        if (!roomId) return;
                        socket.leave(roomId);
                    } catch (err) {
                        console.error('leaveRoom error:', err);
                    }
                });

                socket.on('sendMessage', async (payload) => {
                    try {
                        const { roomId, content } = payload || {};
                        if (!roomId || typeof content !== "string" || !content.trim() || content.length > 4000) return;

                        const room = await ChatRoom.findOne({_id:roomId, isActive:true, members:socket.user.id});
                        if (!room) return;

                        const message = await Message.create({
                            room: roomId,
                            sender: socket.user.id,
                            content: String(content).trim(),
                            readBy: [socket.user.id]
                        });

                        room.lastMessageAt = new Date();
                        await room.save();

                        const populatedMessage = await message.populate({
                            path: 'sender',
                            select: 'firstName lastName role indexNo email'
                        });

                        // Send message only to other room members, not the sender
                        const memberIds = room.members.map(m => m.toString());
                        memberIds.forEach(memberId => {
                            if (memberId !== socket.user.id) {
                                // Send the actual message to room members only
                                io.to(memberId).emit('message', {
                                    roomId,
                                    message: populatedMessage
                                });
                                
                                // Also send notification for unread message count
                                io.to(memberId).emit('messageNotification', {
                                    roomId,
                                    message: populatedMessage
                                });
                            }
                        });

                        // Send confirmation back to sender that message was sent
                        socket.emit('messageSent', {
                            roomId,
                            message: populatedMessage
                        });
                    } catch (err) {
                        console.error('sendMessage error:', err);
                    }
                });


            });
        });

        server.on('error', (error) => {
            if (error && error.code === 'EADDRINUSE') {
                if (attempt < maxRetries) {
                    console.warn(`Port ${currentPort} is in use. Retrying on port ${currentPort + 1}...`);
                    currentPort += 1;
                    attempt += 1;
                    setTimeout(tryListen, 150);
                } else {
                    console.error(`Failed to bind a port after ${maxRetries + 1} attempts.`);
                    process.exit(1);
                }
            } else {
                console.error('Server failed to start:', error);
                process.exit(1);
            }
        });
    };

    tryListen();
};

if (require.main === module) {
    connectDB().then(() => {
        
        startServer(PORT, process.env.NODE_ENV === 'production' ? 0 : 10);
    }).catch(async error => {
        console.error('Startup failed:', error.message.replace(/mongodb[^ ]+/gi,'[database]'));
        await closeDB();
        process.exit(1);
    });
}

module.exports = app;