const express = require('express');
const router = express.Router();
const { authMiddleware, roleMiddleware } = require('../middleware/auth');
const {
    getEvents,
    getEventById,
    createEvent,
    updateEvent,
    deleteEvent,
    getCalendarEvents,
    getEventStats,
    registerForEvent,
    unregisterFromEvent
} = require('../controllers/eventController');

const eventEditors = roleMiddleware(['admin', 'teacher']);

// @route   GET /api/events
// @desc    Get all events with optional filtering
// @access  Private
router.get('/', authMiddleware, getEvents);

// @route   GET /api/events/stats/overview
// @desc    Get event statistics overview
// @access  Private (Admin)
router.get('/stats/overview', authMiddleware, getEventStats);

// @route   GET /api/events/calendar/:year/:month
// @desc    Get events for a specific month
// @access  Private
router.get('/calendar/:year/:month', authMiddleware, getCalendarEvents);

// @route   GET /api/events/:id
// @desc    Get single event by ID
// @access  Private
router.get('/:id', authMiddleware, getEventById);

// @route   POST /api/events
// @desc    Create new event
// @access  Private (Admin/Teacher)
router.post('/', authMiddleware, eventEditors, createEvent);

// @route   PUT /api/events/:id
// @desc    Update event
// @access  Private (Admin/Teacher - creator only)
router.put('/:id', authMiddleware, eventEditors, updateEvent);

// @route   DELETE /api/events/:id
// @desc    Delete event
// @access  Private (Admin/Teacher - creator only)
router.delete('/:id', authMiddleware, eventEditors, deleteEvent);

// @route   POST /api/events/:id/register
// @desc    Register for an event
// @access  Private
router.post('/:id/register', authMiddleware, registerForEvent);

// @route   DELETE /api/events/:id/register
// @desc    Unregister from an event
// @access  Private
router.delete('/:id/register', authMiddleware, unregisterFromEvent);

module.exports = router;