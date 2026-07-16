import mongoose from 'mongoose';
import User from './src/models/User.js';
import dotenv from 'dotenv';

dotenv.config();
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/meetingai';

async function debug() {
  await mongoose.connect(MONGODB_URI);
  console.log('Connected to MongoDB for debug');
  const users = await User.find({});
  users.forEach(u => {
    console.log(`User: name=${u.name}, email=${u.email}, statusEmoji=${u.statusEmoji}, statusText=${u.statusText}, isAway=${u.isAway}`);
  });
  await mongoose.disconnect();
}

debug().catch(console.error);
