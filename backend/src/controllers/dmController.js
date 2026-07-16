import mongoose from 'mongoose';
import DirectMessage from '../models/DirectMessage.js';
import User from '../models/User.js';

// Build deterministic conversationId from 2 user IDs
function buildConversationId(a, b) {
  return [a.toString(), b.toString()].sort().join('_');
}

// GET /api/dm/conversations — list all DM threads for current user
export const getConversations = async (req, res) => {
  try {
    const userId = req.user.id;
    const { workspaceId } = req.query;
    if (!workspaceId) return res.status(400).json({ error: 'workspaceId required' });

    const userObjId = new mongoose.Types.ObjectId(userId);
    const wsObjId = new mongoose.Types.ObjectId(workspaceId);

    const messages = await DirectMessage.aggregate([
      {
        $match: {
          workspaceId: wsObjId,
          $or: [{ sender: userObjId }, { receiver: userObjId }]
        }
      },
      { $sort: { createdAt: -1 } },
      { $group: { _id: '$conversationId', lastMessage: { $first: '$$ROOT' } } },
      { $sort: { 'lastMessage.createdAt': -1 } }
    ]);

    const result = await Promise.all(messages.map(async (m) => {
      const ids = m._id.split('_');
      const otherId = ids.find(id => id !== userId);
      const other = await User.findById(otherId).select('name statusEmoji statusText').lean();
      const unread = await DirectMessage.countDocuments({
        conversationId: m._id,
        receiver: userId,
        read: false
      });
      return {
        conversationId: m._id,
        otherUser: other,
        lastMessage: m.lastMessage,
        unreadCount: unread
      };
    }));

    res.json(result);
  } catch (err) {
    console.error('[DM] getConversations error:', err);
    res.status(500).json({ error: 'Failed to load conversations' });
  }
};

// GET /api/dm/:otherUserId?workspaceId=xxx — get messages with one user
export const getMessages = async (req, res) => {
  try {
    const userId = req.user.id;
    const { otherUserId } = req.params;
    const { workspaceId, limit = 50 } = req.query;
    if (!workspaceId) return res.status(400).json({ error: 'workspaceId required' });

    const convId = buildConversationId(userId, otherUserId);

    const msgs = await DirectMessage.find({ conversationId: convId })
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .lean();

    // Mark received messages as read
    await DirectMessage.updateMany(
      { conversationId: convId, receiver: userId, read: false },
      { read: true }
    );

    res.json(msgs.reverse());
  } catch (err) {
    console.error('[DM] getMessages error:', err);
    res.status(500).json({ error: 'Failed to load messages' });
  }
};

// POST /api/dm/:otherUserId — send a message
export const sendMessage = async (req, res) => {
  try {
    const userId = req.user.id;
    const { otherUserId } = req.params;
    const { message, workspaceId } = req.body;
    if (!message?.trim()) return res.status(400).json({ error: 'message required' });
    if (!workspaceId) return res.status(400).json({ error: 'workspaceId required' });

    const convId = buildConversationId(userId, otherUserId);
    const dm = await DirectMessage.create({
      conversationId: convId,
      sender: userId,
      receiver: otherUserId,
      workspaceId,
      message: message.trim()
    });

    const sender = await User.findById(userId).select('name statusEmoji statusText').lean();

    const payload = {
      _id: dm._id,
      conversationId: convId,
      sender: userId,
      senderName: sender?.name || 'Unknown',
      senderStatusEmoji: sender?.statusEmoji || '',
      receiver: otherUserId,
      message: dm.message,
      createdAt: dm.createdAt
    };

    // Emit to both participants via their private user rooms
    if (req.io) {
      req.io.to(`user:${otherUserId}`).emit('dm-message', payload);
      req.io.to(`user:${userId}`).emit('dm-message', payload);
    }

    res.status(201).json(payload);
  } catch (err) {
    console.error('[DM] sendMessage error:', err);
    res.status(500).json({ error: 'Failed to send message' });
  }
};
