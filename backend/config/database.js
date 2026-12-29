const mongoose = require('mongoose');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const User = require('../models/User');

let local;
async function connectDB() {
  let uri = process.env.MONGODB_URI;
  if (!uri) {
    if (process.env.NODE_ENV === 'production') throw Error('MONGODB_URI is required');
    const { MongoMemoryServer } = require('mongodb-memory-server-core');
    const dbPath = path.resolve(__dirname, '../../.local/db');
    fs.mkdirSync(dbPath, {recursive:true});
    console.log('Starting local MongoDB. First launch downloads the database binary.');
    local = await MongoMemoryServer.create({
      binary: {version:'7.0.28'},
      instance: {dbPath, storageEngine:'wiredTiger', ip:'127.0.0.1',
        args: process.platform === 'win32' ? [] : ['--nounixsocket']}
    });
    uri = local.getUri('child_bubbly');
  }
  await mongoose.connect(uri, {serverSelectionTimeoutMS:10000});
  await User.init();
  if (await User.exists({role:'admin'})) return;
  let email = process.env.ADMIN_EMAIL;
  let password = process.env.ADMIN_PASSWORD;
  if (local && !email && !password) {
    email = 'admin@example.test';
    password = crypto.randomBytes(15).toString('hex');
    const file = path.resolve(__dirname, '../../.local/admin.txt');
    fs.writeFileSync(file, email + '\n' + password + '\n', {mode:0o600});
  }
  if (!email || !password || password.length < 12) {
    throw Error('Set ADMIN_EMAIL and ADMIN_PASSWORD (12+ characters) for initial setup');
  }
  await User.create({email,password,firstName:'School',lastName:'Admin',role:'admin',isFirstLogin:false});
}
async function closeDB() {
  await mongoose.disconnect();
  if (local) await local.stop({doCleanup:false});
}
module.exports = {connectDB, closeDB};
