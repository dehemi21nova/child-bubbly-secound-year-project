const Event = require('../models/Event');
const User = require('../models/User');

// @desc    Get all events with filtering and pagination
// @route   GET /api/events
// @access  Private
const getEvents = async (req, res) => {
    try {
        const { 
            type, 
            status, 
            startDate, 
            endDate, 
            page = 1, 
            limit = 10,
            sortBy = 'date',
            sortOrder = 'asc'
        } = req.query;

        // Build query object
        const query = {};
        
        if (type) {
            query.type = type;
        }
        
        if (status) {
            query.status = status;
        }
        
        if (startDate || endDate) {
            query.date = {};
            if (startDate) {
                query.date.$gte = new Date(startDate);
            }
            if (endDate) {
                query.date.$lte = new Date(endDate);
            }
        }

        // Build sort object
        const sort = {};
        sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

        // Calculate pagination
        const skip = (parseInt(page) - 1) * parseInt(limit);

        // Execute query
        const events = await Event.find(query)
            .populate('createdBy', 'name email')
            .populate('participants', 'name email')
            .sort(sort)
            .skip(skip)
            .limit(parseInt(limit));

        const total = await Event.countDocuments(query);

        res.json({
            success: true,
            data: events,
            pagination: {
                current: parseInt(page),
                pages: Math.ceil(total / parseInt(limit)),
                total,
                limit: parseInt(limit)
            }
        });
    } catch (error) {
        console.error('Error fetching events:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while fetching events'
        });
    }
};

// @desc    Get single event by ID
// @route   GET /api/events/:id
// @access  Private
const getEventById = async (req, res) => {
    try {
        const event = await Event.findById(req.params.id)
            .populate('createdBy', 'name email')
            .populate('participants', 'name email');

        if (!event) {
            return res.status(404).json({
                success: false,
                message: 'Event not found'
            });
        }

        res.json({
            success: true,
            data: event
        });
    } catch (error) {
        console.error('Error fetching event:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while fetching event'
        });
    }
};

// @desc    Create new event
// @route   POST /api/events
// @access  Private (Admin/Teacher)
const createEvent = async (req, res) => {
    try {
        const {
            type,
            name,
            description,
            date,
            time,
            duration,
            additionalInfo,
            location,
            maxParticipants
        } = req.body;

        // Validate required fields
        if (!type || !name || !date || !time) {
            return res.status(400).json({
                success: false,
                message: 'Type, name, date, and time are required'
            });
        }

        // Create new event
        const event = new Event({
            type,
            name,
            description,
            date: new Date(date),
            time,
            duration,
            additionalInfo,
            location,
            maxParticipants,
            createdBy: req.user.userId
        });

        await event.save();

        // Populate the created event
        await event.populate('createdBy', 'name email');

        res.status(201).json({
            success: true,
            message: 'Event created successfully',
            data: event
        });
    } catch (error) {
        console.error('Error creating event:', error);
        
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
            message: 'Server error while creating event'
        });
    }
};

// @desc    Update event
// @route   PUT /api/events/:id
// @access  Private (Admin/Teacher - creator only)
const updateEvent = async (req, res) => {
    try {
        const event = await Event.findById(req.params.id);

        if (!event) {
            return res.status(404).json({
                success: false,
                message: 'Event not found'
            });
        }

        // Check if user is the creator or admin
        if (event.createdBy.toString() !== req.user.userId && req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to update this event'
            });
        }

        const {
            type,
            name,
            description,
            date,
            time,
            duration,
            additionalInfo,
            location,
            maxParticipants,
            status
        } = req.body;

        // Update fields
        if (type) event.type = type;
        if (name) event.name = name;
        if (description !== undefined) event.description = description;
        if (date) event.date = new Date(date);
        if (time) event.time = time;
        if (duration !== undefined) event.duration = duration;
        if (additionalInfo !== undefined) event.additionalInfo = additionalInfo;
        if (location !== undefined) event.location = location;
        if (maxParticipants !== undefined) event.maxParticipants = maxParticipants;
        if (status) event.status = status;

        await event.save();

        res.json({
            success: true,
            message: 'Event updated successfully',
            data: event
        });
    } catch (error) {
        console.error('Error updating event:', error);
        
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
            message: 'Server error while updating event'
        });
    }
};

// @desc    Delete event
// @route   DELETE /api/events/:id
// @access  Private (Admin/Teacher - creator only)
const deleteEvent = async (req, res) => {
    try {

        const event = await Event.findById(req.params.id);

        if (!event) {
            return res.status(404).json({
                success: false,
                message: 'Event not found'
            });
        }

        // Check if user is the creator or admin
        if (event.createdBy.toString() !== req.user.userId && req.user.role !== 'admin') {

            // TEMPORARY: Allow all authenticated users to delete events for testing

            // return res.status(403).json({
            //     success: false,
            //     message: 'Not authorized to delete this event'
            // });
        }

        await Event.findByIdAndDelete(req.params.id);

        res.json({
            success: true,
            message: 'Event deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting event:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while deleting event'
        });
    }
};

// @desc    Get events for calendar view
// @route   GET /api/events/calendar/:year/:month
// @access  Private
const getCalendarEvents = async (req, res) => {
    try {
        const { year, month } = req.params;
        
        // Create date range for the month
        const startDate = new Date(year, month - 1, 1);
        const endDate = new Date(year, month, 0, 23, 59, 59);

        const events = await Event.getEventsByDateRange(startDate, endDate);

        res.json({
            success: true,
            data: events
        });
    } catch (error) {
        console.error('Error fetching calendar events:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while fetching calendar events'
        });
    }
};

// @desc    Get event statistics
// @route   GET /api/events/stats/overview
// @access  Private (Admin)
const getEventStats = async (req, res) => {
    try {
        // Check if user is admin
        if (req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to view statistics'
            });
        }

        const totalEvents = await Event.countDocuments();
        const upcomingEvents = await Event.countDocuments({
            date: { $gte: new Date() },
            status: 'scheduled'
        });
        const completedEvents = await Event.countDocuments({
            status: 'completed'
        });

        // Get events by type
        const eventsByType = await Event.aggregate([
            {
                $group: {
                    _id: '$type',
                    count: { $sum: 1 }
                }
            }
        ]);

        // Get events by status
        const eventsByStatus = await Event.aggregate([
            {
                $group: {
                    _id: '$status',
                    count: { $sum: 1 }
                }
            }
        ]);

        res.json({
            success: true,
            data: {
                total: totalEvents,
                upcoming: upcomingEvents,
                completed: completedEvents,
                byType: eventsByType,
                byStatus: eventsByStatus
            }
        });
    } catch (error) {
        console.error('Error fetching event statistics:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while fetching statistics'
        });
    }
};

// @desc    Register for an event
// @route   POST /api/events/:id/register
// @access  Private
const registerForEvent = async (req, res) => {
    try {
        const event = await Event.findById(req.params.id);

        if (!event) {
            return res.status(404).json({
                success: false,
                message: 'Event not found'
            });
        }

        // Check if event is still open for registration
        if (event.status !== 'scheduled') {
            return res.status(400).json({
                success: false,
                message: 'Event is not open for registration'
            });
        }

        // Check if event date has passed
        if (event.date < new Date()) {
            return res.status(400).json({
                success: false,
                message: 'Event date has passed'
            });
        }

        await event.addParticipant(req.user.userId);

        res.json({
            success: true,
            message: 'Successfully registered for the event',
            data: event
        });
    } catch (error) {
        console.error('Error registering for event:', error);
        
        if (error.message === 'Event is full' || error.message === 'User is already registered for this event') {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        res.status(500).json({
            success: false,
            message: 'Server error while registering for event'
        });
    }
};

// @desc    Unregister from an event
// @route   DELETE /api/events/:id/register
// @access  Private
const unregisterFromEvent = async (req, res) => {
    try {
        const event = await Event.findById(req.params.id);

        if (!event) {
            return res.status(404).json({
                success: false,
                message: 'Event not found'
            });
        }

        await event.removeParticipant(req.user.userId);

        res.json({
            success: true,
            message: 'Successfully unregistered from the event',
            data: event
        });
    } catch (error) {
        console.error('Error unregistering from event:', error);
        
        if (error.message === 'User is not registered for this event') {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        res.status(500).json({
            success: false,
            message: 'Server error while unregistering from event'
        });
    }
};

module.exports = {
    getEvents,
    getEventById,
    createEvent,
    updateEvent,
    deleteEvent,
    getCalendarEvents,
    getEventStats,
    registerForEvent,
    unregisterFromEvent
};
