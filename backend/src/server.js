import express from 'express';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import jwt from 'jsonwebtoken';
import { fileURLToPath } from 'url';

// Import Models for migration + index setup
import User from './models/User.js';
import Workspace from './models/Workspace.js';
import Meeting from './models/Meeting.js';
import Task from './models/Task.js';
import ChatHistory from './models/ChatHistory.js';
import ProjectMessage from './models/ProjectMessage.js';
import Project from './models/Project.js';

// Import Routes
import authRoutes from './routes/authRoutes.js';
import meetingRoutes from './routes/meetingRoutes.js';
import taskRoutes from './routes/taskRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import workspaceRoutes from './routes/workspaceRoutes.js';
import projectRoutes from './routes/projectRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import dmRoutes from './routes/dmRoutes.js';
import { globalRateLimiter } from './middlewares/rateLimit.js';

// Import Socket.IO Gateway
import { attachSocketIO } from './socket/gateway.js';

// Load Environment Variables
dotenv.config();

const app = express();
const httpServer = createServer(app); // Wrap Express in HTTP server for Socket.IO
const PORT = process.env.PORT || 5001;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/meetingai';

// ── Socket.IO Server ──────────────────────────────────────────────────
const io = new SocketIOServer(httpServer, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    methods: ['GET', 'POST'],
    credentials: true
  },
  // Connection state recovery — clients reconnect and get missed messages
  connectionStateRecovery: {
    maxDisconnectionDuration: 2 * 60 * 1000, // 2 minutes
    skipMiddlewares: true
  }
});

// Attach gateway handlers (auth, rooms, messaging, typing)
attachSocketIO(io);

// ── ES Module dirname resolution ──────────────────────────────────────
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure upload directory exists
const uploadDir = process.env.UPLOAD_DIR || 'uploads';
const uploadPath = path.resolve(uploadDir);
if (!fs.existsSync(uploadPath)) {
  fs.mkdirSync(uploadPath, { recursive: true });
}

// ── Middlewares ───────────────────────────────────────────────────────
const allowedOrigins = [
  process.env.FRONTEND_URL || 'http://localhost:3000',
  'http://localhost:3001'
];
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, curl)
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    callback(new Error('CORS: Origin not allowed'));
  },
  credentials: true
}));
app.use(globalRateLimiter);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded audio files — protected by token auth
app.use('/uploads', (req, res, next) => {
  // Allow token via query param for direct audio/PDF links
  const token = req.headers.authorization?.split(' ')[1] || req.query.token;
  if (!token) return res.status(401).json({ error: 'Authentication required.' });
  try {
    jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token.' });
  }
}, express.static(uploadPath));

// Attach Socket.IO instance to request object
app.use((req, res, next) => {
  req.io = io;
  next();
});

// ── Routes Mapping ────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/meetings', meetingRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/workspaces', workspaceRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/dm', dmRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', time: new Date(), realtime: 'socket.io' });
});

// ── MongoDB Index Setup (Discord-style: index before queries) ─────────
const ensureIndexes = async () => {
  try {
    // Messages: sorted by time within a channel (most critical for performance)
    await ProjectMessage.collection.createIndex(
      { projectId: 1, createdAt: -1 },
      { background: true }
    );

    // Projects: lookup by workspace + privacy filter
    await Project.collection.createIndex(
      { workspace: 1, isPrivate: 1 },
      { background: true }
    );

    // Workspace member lookup
    await Workspace.collection.createIndex(
      { 'members.user': 1 },
      { background: true }
    );

    console.log('[DB] Indexes ensured — queries optimized.');
  } catch (err) {
    console.warn('[DB] Index creation warning:', err.message);
  }
};

// ── Auto-migration for legacy database items ──────────────────────────
const MigrationSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  completedAt: { type: Date, default: Date.now }
});
const Migration = mongoose.models.Migration || mongoose.model('Migration', MigrationSchema);

const runDataMigration = async () => {
  try {
    const alreadyRun = await Migration.findOne({ name: 'default_workspace_migration' });
    if (alreadyRun) {
      console.log('Workspace migration already completed. Skipping.');
      return;
    }

    console.log('Checking database for workspace migrations...');
    const users = await User.find();
    for (const user of users) {
      let workspace = await Workspace.findOne({ owner: user._id });
      if (!workspace) {
        workspace = await Workspace.findOne({ 'members.user': user._id });
      }

      if (!workspace) {
        const inviteCode = crypto.randomBytes(4).toString('hex').toUpperCase();
        workspace = await Workspace.create({
          name: `${user.name || 'User'}'s Space`,
          inviteCode,
          owner: user._id,
          members: [{ user: user._id, role: 'manager' }]
        });
        console.log(`Created default workspace "${workspace.name}" for user ${user.email}`);
      }

      const meetingResult = await Meeting.updateMany(
        { organizer: user._id, workspace: { $exists: false } },
        { $set: { workspace: workspace._id } }
      );
      if (meetingResult.modifiedCount > 0) {
        console.log(`Migrated ${meetingResult.modifiedCount} meetings to workspace "${workspace.name}"`);
      }

      const workspaceMeetings = await Meeting.find({ workspace: workspace._id });
      const meetingIds = workspaceMeetings.map(m => m._id);
      const taskResult = await Task.updateMany(
        { meetingId: { $in: meetingIds }, workspace: { $exists: false } },
        { $set: { workspace: workspace._id } }
      );
      if (taskResult.modifiedCount > 0) {
        console.log(`Migrated ${taskResult.modifiedCount} tasks to workspace "${workspace.name}"`);
      }

      const chatResult = await ChatHistory.updateMany(
        { userId: user._id, workspace: { $exists: false } },
        { $set: { workspace: workspace._id } }
      );
      if (chatResult.modifiedCount > 0) {
        console.log(`Migrated ${chatResult.modifiedCount} chat logs to workspace "${workspace.name}"`);
      }
    }
    
    await Migration.create({ name: 'default_workspace_migration' });
    console.log('Workspace migration completed successfully.');
  } catch (err) {
    console.error('Error running workspace migration:', err);
  }
};

// ── Database Connection and Server Startup ────────────────────────────
mongoose.connect(MONGODB_URI)
  .then(async () => {
    console.log('Successfully connected to MongoDB.');
    await ensureIndexes();
    await runDataMigration();
    // Use httpServer (not app.listen) — required for Socket.IO
    httpServer.listen(PORT, () => {
      console.log(`Server is running on port ${PORT} (HTTP + WebSocket)`);
    });
  })
  .catch((err) => {
    console.error('Database connection error:', err);
    process.exit(1);
  });
