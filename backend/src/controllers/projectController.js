import Project from '../models/Project.js';
import ProjectMessage from '../models/ProjectMessage.js';
import User from '../models/User.js';
import Workspace from '../models/Workspace.js';
import { cache } from '../utils/cache.js';

// Format project name to Slack channel style (e.g., "Marketing Team" -> "marketing-team")
const formatChannelName = (name) => {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-\s]/g, '')
    .replace(/\s+/g, '-');
};

// Helper: verify user is workspace owner
const verifyOwner = async (workspaceId, userId) => {
  const workspace = await Workspace.findById(workspaceId);
  if (!workspace) return { ok: false, error: 'Workspace not found.', status: 404 };
  if (workspace.owner.toString() !== userId) {
    return { ok: false, error: 'Chỉ có chủ sở hữu Workspace mới được thực hiện thao tác này.', status: 403 };
  }
  return { ok: true, workspace };
};

// Create a new project channel
export const createProject = async (req, res) => {
  const { name, description, isPrivate, members } = req.body;

  try {
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Project name is required.' });
    }

    const ownerCheck = await verifyOwner(req.workspaceId, req.user.id);
    if (!ownerCheck.ok) return res.status(ownerCheck.status).json({ error: ownerCheck.error });

    const formattedName = formatChannelName(name);

    const exists = await Project.findOne({ name: formattedName, workspace: req.workspaceId });
    if (exists) {
      return res.status(400).json({ error: `Project #${formattedName} already exists in this workspace.` });
    }

    const project = await Project.create({
      name: formattedName,
      description: description?.trim() || '',
      workspace: req.workspaceId,
      creator: req.user.id,
      isPrivate: !!isPrivate,
      members: isPrivate ? (members || []) : []
    });

    // Invalidate projects cache for this workspace
    await cache.del(`ws:${req.workspaceId}:projects:${req.user.id}`);

    res.status(201).json(project);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Update a project channel (name, description, privacy, members)
export const updateProject = async (req, res) => {
  const { projectId } = req.params;
  const { name, description, isPrivate, members } = req.body;

  try {
    const ownerCheck = await verifyOwner(req.workspaceId, req.user.id);
    if (!ownerCheck.ok) return res.status(ownerCheck.status).json({ error: ownerCheck.error });

    const project = await Project.findOne({ _id: projectId, workspace: req.workspaceId });
    if (!project) return res.status(404).json({ error: 'Kênh không tồn tại.' });

    if (name && name.trim()) {
      const formattedName = formatChannelName(name);
      // Check uniqueness only if name is actually changing
      if (formattedName !== project.name) {
        const exists = await Project.findOne({
          name: formattedName,
          workspace: req.workspaceId,
          _id: { $ne: projectId }
        });
        if (exists) return res.status(400).json({ error: `Kênh #${formattedName} đã tồn tại.` });
        project.name = formattedName;
      }
    }

    if (description !== undefined) project.description = description.trim();
    if (isPrivate !== undefined) {
      project.isPrivate = !!isPrivate;
      if (!isPrivate) project.members = []; // clear members list when switching to public
    }
    if (members !== undefined && project.isPrivate) {
      project.members = members;
    }

    await project.save();

    // Invalidate caches
    await cache.delPattern(`ws:${req.workspaceId}:projects:*`);

    res.json(project);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Kick a member from a private channel
export const kickMember = async (req, res) => {
  const { projectId, memberId } = req.params;

  try {
    const ownerCheck = await verifyOwner(req.workspaceId, req.user.id);
    if (!ownerCheck.ok) return res.status(ownerCheck.status).json({ error: ownerCheck.error });

    const project = await Project.findOne({ _id: projectId, workspace: req.workspaceId });
    if (!project) return res.status(404).json({ error: 'Kênh không tồn tại.' });

    project.members = project.members.filter(m => m.toString() !== memberId);
    await project.save();

    res.json({ message: 'Thành viên đã được xóa khỏi kênh.', project });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get all project channels the user has permission to see (with Redis cache)
export const getProjects = async (req, res) => {
  try {
    // Cache key scoped to workspace + user (private channels differ per user)
    const cacheKey = `ws:${req.workspaceId}:projects:${req.user.id}`;
    const cached = await cache.get(cacheKey);
    if (cached) return res.json(cached);

    let projects = await Project.find({
      workspace: req.workspaceId,
      $or: [
        { isPrivate: { $ne: true } },
        { creator: req.user.id },
        { members: req.user.id }
      ]
    }).sort({ name: 1 }).lean();

    if (projects.length === 0) {
      const general = await Project.create({
        name: 'general',
        description: 'Kênh trò chuyện chung cho không gian làm việc',
        workspace: req.workspaceId,
        creator: req.user.id,
        isPrivate: false,
        members: []
      });
      projects = [general.toObject()];
    }

    // Cache for 15 seconds
    await cache.set(cacheKey, projects, 15);
    res.json(projects);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Send a message inside a project channel
export const sendProjectMessage = async (req, res) => {
  const { projectId } = req.params;
  const { message, parentId, attachments } = req.body;

  try {
    if ((!message || !message.trim()) && (!attachments || attachments.length === 0)) {
      return res.status(400).json({ error: 'Nội dung tin nhắn hoặc tệp đính kèm là bắt buộc.' });
    }

    const project = await Project.findOne({
      _id: projectId,
      workspace: req.workspaceId,
      $or: [
        { isPrivate: { $ne: true } },
        { creator: req.user.id },
        { members: req.user.id }
      ]
    });

    if (!project) {
      return res.status(404).json({ error: 'Project not found or access denied.' });
    }

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User profile not found.' });

    const projectMessage = await ProjectMessage.create({
      projectId: project._id,
      sender: req.user.id,
      senderName: user.name || 'Anonymous',
      message: (message || '').trim(),
      parentId: parentId || null,
      attachments: attachments || []
    });

    if (req.io) {
      req.io.to(`channel:${project._id}`).emit('new-message', {
        _id: projectMessage._id,
        projectId: project._id,
        sender: req.user.id,
        senderName: user.name || 'Anonymous',
        message: projectMessage.message,
        parentId: projectMessage.parentId,
        attachments: projectMessage.attachments || [],
        reactions: projectMessage.reactions || [],
        createdAt: projectMessage.createdAt
      });
    }

    // Trigger Notification center mentions helper async (doesn't block response)
    const Workspace = mongoose.model('Workspace');
    Workspace.findById(req.workspaceId)
      .then(async (ws) => {
        if (!ws) return;
        
        // Accumulate workspace members list
        const memberIds = [ws.owner, ...ws.members.map(m => m.user)].map(id => id.toString());
        
        // Import controller helper dynamically to avoid circular references
        const { createMentionNotifications } = await import('./notificationController.js');
        
        await createMentionNotifications(
          req.io,
          project._id,
          project.name,
          { _id: req.user.id, name: user.name },
          projectMessage.message,
          memberIds
        );
      })
      .catch((err) => {
        console.error('[Notification Trigger] workspace fetch failed:', err);
      });

    res.status(201).json(projectMessage);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Toggle emoji reaction on a message
export const toggleReaction = async (req, res) => {
  const { projectId, messageId } = req.params;
  const { emoji } = req.body;

  try {
    if (!emoji) {
      return res.status(400).json({ error: 'Emoji is required.' });
    }

    const project = await Project.findOne({
      _id: projectId,
      workspace: req.workspaceId,
      $or: [
        { isPrivate: { $ne: true } },
        { creator: req.user.id },
        { members: req.user.id }
      ]
    }).lean();

    if (!project) {
      return res.status(404).json({ error: 'Project not found or access denied.' });
    }

    const message = await ProjectMessage.findById(messageId);
    if (!message) {
      return res.status(404).json({ error: 'Message not found.' });
    }

    const userId = req.user.id;
    let reaction = message.reactions.find(r => r.emoji === emoji);

    if (reaction) {
      const userIndex = reaction.users.indexOf(userId);
      if (userIndex !== -1) {
        reaction.users.splice(userIndex, 1);
        if (reaction.users.length === 0) {
          message.reactions = message.reactions.filter(r => r.emoji !== emoji);
        }
      } else {
        reaction.users.push(userId);
      }
    } else {
      message.reactions.push({ emoji, users: [userId] });
    }

    await message.save();

    // Broadcast updated reactions list to the room
    if (req.io) {
      req.io.to(`channel:${projectId}`).emit('message-reaction-updated', {
        messageId: message._id,
        reactions: message.reactions
      });
    }

    res.json(message.reactions);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Upload an attachment for a chat message
export const uploadChatAttachment = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded.' });
    }

    const fileType = req.file.mimetype.startsWith('image/') 
      ? 'image' 
      : req.file.mimetype.startsWith('video/') 
        ? 'video' 
        : 'file';

    res.json({
      url: `/uploads/${req.file.filename}`,
      fileType,
      name: req.file.originalname
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get message history — cursor-based pagination (Discord/Slack style)
// GET /projects/:id/messages?before=<messageId>&limit=50
export const getProjectMessages = async (req, res) => {
  const { projectId } = req.params;
  const { before, limit = 50 } = req.query;
  const pageSize = Math.min(parseInt(limit), 100); // Cap at 100

  try {
    const project = await Project.findOne({
      _id: projectId,
      workspace: req.workspaceId,
      $or: [
        { isPrivate: { $ne: true } },
        { creator: req.user.id },
        { members: req.user.id }
      ]
    }).lean();

    if (!project) {
      return res.status(404).json({ error: 'Project not found or access denied.' });
    }

    // Build cursor query — fetch messages BEFORE the given message ID
    const query = { projectId: project._id, parentId: null };
    if (before) {
      query._id = { $lt: before }; // Cursor: older than 'before'
    }

    const messages = await ProjectMessage
      .find(query)
      .sort({ _id: -1 })  // Newest first
      .limit(pageSize)
      .lean();

    // Fetch reply counts for these messages
    const messageIds = messages.map(m => m._id);
    const replyCounts = await ProjectMessage.aggregate([
      { $match: { projectId: project._id, parentId: { $in: messageIds } } },
      { $group: { _id: '$parentId', count: { $sum: 1 } } }
    ]);

    const replyCountMap = {};
    replyCounts.forEach(item => {
      replyCountMap[item._id.toString()] = item.count;
    });

    const enrichedMessages = messages.map(m => ({
      ...m,
      replyCount: replyCountMap[m._id.toString()] || 0
    }));

    // Reverse to chronological order for display
    enrichedMessages.reverse();

    res.json({
      messages: enrichedMessages,
      hasMore: enrichedMessages.length === pageSize,
      oldestId: enrichedMessages.length > 0 ? enrichedMessages[0]._id : null
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get all replies for a thread
export const getThreadReplies = async (req, res) => {
  const { projectId, messageId } = req.params;

  try {
    const project = await Project.findOne({
      _id: projectId,
      workspace: req.workspaceId,
      $or: [
        { isPrivate: { $ne: true } },
        { creator: req.user.id },
        { members: req.user.id }
      ]
    }).lean();

    if (!project) {
      return res.status(404).json({ error: 'Project not found or access denied.' });
    }

    const replies = await ProjectMessage.find({
      projectId: project._id,
      parentId: messageId
    })
    .sort({ createdAt: 1 })
    .lean();

    res.json(replies);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Edit a message — sender only
export const editMessage = async (req, res) => {
  const { projectId, messageId } = req.params;
  const { message } = req.body;

  try {
    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Nội dung tin nhắn không được để trống.' });
    }

    const msg = await ProjectMessage.findById(messageId);
    if (!msg) return res.status(404).json({ error: 'Tin nhắn không tồn tại.' });

    if (msg.sender.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Bạn chỉ có thể chỉnh sửa tin nhắn của chính mình.' });
    }

    msg.message = message.trim();
    msg.isEdited = true;
    msg.editedAt = new Date();
    await msg.save();

    if (req.io) {
      req.io.to(`channel:${projectId}`).emit('message-edited', {
        messageId: msg._id,
        message: msg.message,
        isEdited: true,
        editedAt: msg.editedAt
      });
    }

    res.json(msg);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Delete a message — sender or workspace owner
export const deleteMessage = async (req, res) => {
  const { projectId, messageId } = req.params;

  try {
    const msg = await ProjectMessage.findById(messageId);
    if (!msg) return res.status(404).json({ error: 'Tin nhắn không tồn tại.' });

    // Check if user is sender OR workspace owner
    const workspace = await (await import('../models/Workspace.js')).default.findById(req.workspaceId).lean();
    const isOwner = workspace && workspace.owner.toString() === req.user.id;
    const isSender = msg.sender.toString() === req.user.id;

    if (!isSender && !isOwner) {
      return res.status(403).json({ error: 'Bạn không có quyền xóa tin nhắn này.' });
    }

    await ProjectMessage.deleteOne({ _id: messageId });

    // Also delete all replies in this thread
    await ProjectMessage.deleteMany({ parentId: messageId });

    if (req.io) {
      req.io.to(`channel:${projectId}`).emit('message-deleted', {
        messageId,
        projectId
      });
    }

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Toggle pin/unpin a message — workspace owner only
export const pinMessage = async (req, res) => {
  const { projectId, messageId } = req.params;

  try {
    const workspace = await (await import('../models/Workspace.js')).default.findById(req.workspaceId).lean();
    const isOwner = workspace && workspace.owner.toString() === req.user.id;

    const msg = await ProjectMessage.findById(messageId);
    if (!msg) return res.status(404).json({ error: 'Tin nhắn không tồn tại.' });

    // Any member can pin/unpin (toggle)
    msg.isPinned = !msg.isPinned;
    msg.pinnedAt = msg.isPinned ? new Date() : null;
    msg.pinnedBy = msg.isPinned ? req.user.id : null;
    await msg.save();

    if (req.io) {
      req.io.to(`channel:${projectId}`).emit('message-pinned', {
        messageId: msg._id,
        isPinned: msg.isPinned,
        pinnedAt: msg.pinnedAt,
        pinnedBy: req.user.id
      });
    }

    res.json({ isPinned: msg.isPinned, messageId: msg._id });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get all pinned messages in a channel
export const getPinnedMessages = async (req, res) => {
  const { projectId } = req.params;

  try {
    const project = await Project.findOne({
      _id: projectId,
      workspace: req.workspaceId,
      $or: [
        { isPrivate: { $ne: true } },
        { creator: req.user.id },
        { members: req.user.id }
      ]
    }).lean();

    if (!project) return res.status(404).json({ error: 'Project not found or access denied.' });

    const pinnedMessages = await ProjectMessage.find({
      projectId: project._id,
      isPinned: true
    }).sort({ pinnedAt: -1 }).lean();

    res.json(pinnedMessages);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

