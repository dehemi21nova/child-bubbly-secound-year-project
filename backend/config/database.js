
const mongoose = require('mongoose');
const User = require('../models/User');

async function connectDB() {
    const uri = process.env.MONGODB_URI;

    if (!uri) {
        throw new Error('MONGODB_URI is required');
    }

    await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 10000
    });

    await User.init();

    console.log('MongoDB connected successfully');

    const adminExists = await User.exists({
        role: 'admin'
    });

    if (adminExists) return;

    const email = process.env.ADMIN_EMAIL;
    const password = process.env.ADMIN_PASSWORD;

    if (!email || !password || password.length < 12) {
        throw new Error(
            'Set ADMIN_EMAIL and ADMIN_PASSWORD (12+ characters) for initial setup'
        );
    }

    await User.create({
        email,
        password,
        firstName: 'School',
        lastName: 'Admin',
        role: 'admin',
        isFirstLogin: false
    });

    console.log('Initial admin account created');
}

async function closeDB() {
    await mongoose.disconnect();
}

module.exports = { connectDB, closeDB };
