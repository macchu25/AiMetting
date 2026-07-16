import jwt from 'jsonwebtoken';
import ProjectMessage from '../models/ProjectMessage.js';
import Project from '../models/Project.js';
import User from '../models/User.js';
import { cache } from '../utils/cache.js';

/**
 * Attach Socket.IO to the HTTP server.
 * Architecture inspired by Discord's Gateway pattern:
 *   - Clients connect once, join channel "rooms"
 *   - Server pushes events to rooms — zero polling
 *   - Redis Pub/Sub (if available) syncs events across multiple server instances
 */
// Track online users globally: map of userId -> Set of socketIds
const onlineUsers = new Map();

export function attachSocketIO(io) {
  // ── Authentication middleware ──────────────────────────────────
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Authentication required'));
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id || decoded.userId;
      socket.userName = decoded.name || 'Unknown';
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  // ── Connection handler ──────────────────────────────────────────
  io.on('connection', (socket) => {
    console.log(`[Socket.IO] User connected: ${socket.userId} (${socket.id})`);
    
    // Join a private room for target user notifications
    socket.join(`user:${socket.userId}`);

    // Add socket to the user's online sockets set
    if (!onlineUsers.has(socket.userId)) {
      onlineUsers.set(socket.userId, new Set());
    }
    onlineUsers.get(socket.userId).add(socket.id);

    // Track user's active workspace for scoping events
    let activeWorkspaceId = null;

    // Helper to broadcast presence updates
    const broadcastPresence = (workspaceId, isOnline) => {
      if (!workspaceId) return;
      io.to(`ws:${workspaceId}`).emit(isOnline ? 'user-online' : 'user-offline', {
        userId: socket.userId
      });
    };

    // ── JOIN workspace (scopes all events) ─────────────────────
    socket.on('join-workspace', (workspaceId) => {
      if (activeWorkspaceId) {
        socket.leave(`ws:${activeWorkspaceId}`);
      }
      activeWorkspaceId = workspaceId;
      socket.join(`ws:${workspaceId}`);

      // Broadcast to workspace that this user is online
      broadcastPresence(workspaceId, true);
    });

    // ── GET ONLINE USERS ───────────────────────────────────────
    socket.on('get-online-users', () => {
      // Return list of online userIds in the current workspace
      const onlineList = Array.from(onlineUsers.keys());
      socket.emit('online-users-list', onlineList);
    });

    // ── JOIN channel room ───────────────────────────────────────
    socket.on('join-channel', async (channelId) => {
      // Verify access before joining room
      const project = await Project.findOne({
        _id: channelId,
        $or: [
          { isPrivate: { $ne: true } },
          { creator: socket.userId },
          { members: socket.userId }
        ]
      }).lean();

      if (!project) {
        socket.emit('error', { message: 'Access denied to channel.' });
        return;
      }

      socket.join(`channel:${channelId}`);
      socket.emit('joined-channel', { channelId });
    });

    // ── LEAVE channel room ──────────────────────────────────────
    socket.on('leave-channel', (channelId) => {
      socket.leave(`channel:${channelId}`);
    });

    // ── SEND MESSAGE (Discord-style: validate → save → broadcast) ──
    socket.on('send-message', async (data) => {
      const { channelId, message, workspaceId } = data;

      if (!message?.trim() || !channelId) return;

      try {
        // Verify channel access
        const project = await Project.findOne({
          _id: channelId,
          workspace: workspaceId || activeWorkspaceId,
          $or: [
            { isPrivate: { $ne: true } },
            { creator: socket.userId },
            { members: socket.userId }
          ]
        }).lean();

        if (!project) {
          socket.emit('error', { message: 'Cannot send to this channel.' });
          return;
        }

        // Get sender info (cached)
        let senderName = socket.userName;
        const userCacheKey = `user:${socket.userId}:name`;
        const cachedName = await cache.get(userCacheKey);
        if (cachedName) {
          senderName = cachedName;
        } else {
          const user = await User.findById(socket.userId).lean();
          senderName = user?.name || 'Anonymous';
          await cache.set(userCacheKey, senderName, 3600); // Cache 1 hour
        }

        // Persist to MongoDB
        const savedMessage = await ProjectMessage.create({
          projectId: channelId,
          sender: socket.userId,
          senderName,
          message: message.trim(),
          parentId: data.parentId || null
        });

        // Broadcast to all clients in the channel room
        // (This is exactly how Discord/Slack works — push to room, not poll)
        io.to(`channel:${channelId}`).emit('new-message', {
          _id: savedMessage._id,
          projectId: channelId,
          sender: socket.userId,
          senderName,
          message: savedMessage.message,
          parentId: savedMessage.parentId,
          createdAt: savedMessage.createdAt
        });

      } catch (err) {
        console.error('[Socket.IO] send-message error:', err);
        socket.emit('error', { message: 'Failed to send message.' });
      }
    });

    // ── TYPING INDICATOR (like Slack's typing bubbles) ────────────
    socket.on('typing-start', ({ channelId, userName }) => {
      socket.to(`channel:${channelId}`).emit('user-typing', {
        userId: socket.userId,
        userName: userName || socket.userName
      });
    });

    socket.on('typing-stop', ({ channelId }) => {
      socket.to(`channel:${channelId}`).emit('user-stopped-typing', {
        userId: socket.userId
      });
    });

    // ── DISCONNECT ──────────────────────────────────────────────
    socket.on('disconnect', (reason) => {
      console.log(`[Socket.IO] User disconnected: ${socket.userId} (${reason})`);
      
      const userSockets = onlineUsers.get(socket.userId);
      if (userSockets) {
        userSockets.delete(socket.id);
        if (userSockets.size === 0) {
          onlineUsers.delete(socket.userId);
          // Broadcast that the user is now offline
          broadcastPresence(activeWorkspaceId, false);
        }
      }
    });
  });

  console.log('[Socket.IO] Gateway attached — real-time ready.');
}
