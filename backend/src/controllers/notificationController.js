import Notification from '../models/Notification.js';

// GET /api/notifications — last 30 notifications for current user
export const getNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({ recipient: req.user.id })
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();

    const unreadCount = await Notification.countDocuments({
      recipient: req.user.id,
      isRead: false
    });

    res.json({ notifications, unreadCount });
  } catch (err) {
    console.error('[Notification] getNotifications error:', err);
    res.status(500).json({ error: 'Không thể tải thông báo.' });
  }
};

// PUT /api/notifications/read-all — mark all as read
export const markAllAsRead = async (req, res) => {
  try {
    await Notification.updateMany(
      { recipient: req.user.id, isRead: false },
      { $set: { isRead: true } }
    );
    res.json({ success: true });
  } catch (err) {
    console.error('[Notification] markAllAsRead error:', err);
    res.status(500).json({ error: 'Không thể cập nhật thông báo.' });
  }
};

// PUT /api/notifications/:id/read — mark single notification as read
export const markOneAsRead = async (req, res) => {
  try {
    await Notification.findOneAndUpdate(
      { _id: req.params.id, recipient: req.user.id },
      { $set: { isRead: true } }
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Không thể cập nhật thông báo.' });
  }
};

/**
 * Helper: Create notifications for an @mention event.
 * Called from projectController after a message is saved.
 *
 * @param {Object} io          - Socket.IO server instance
 * @param {string} projectId   - Channel/project ID
 * @param {string} projectName - Human-readable channel name
 * @param {Object} sender      - { _id, name }
 * @param {string} message     - Raw HTML message content
 * @param {string[]} memberIds - All workspace member IDs (excluding sender)
 */
export const createMentionNotifications = async (io, projectId, projectName, sender, message, memberIds) => {
  try {
    // Parse HTML to extract all mentioned user IDs (data-user-id="...")
    const mentionedIds = new Set();
    const mentionRegex = /data-user-id="([^"]+)"/g;
    let match;
    while ((match = mentionRegex.exec(message)) !== null) {
      mentionedIds.add(match[1]);
    }

    if (mentionedIds.size === 0) return;

    const isAll = mentionedIds.has('all');
    const recipients = isAll
      ? memberIds.filter(id => id.toString() !== sender._id.toString())
      : [...mentionedIds]
          .filter(id => id !== 'all' && id !== sender._id.toString())
          .filter(id => memberIds.some(m => m.toString() === id));

    if (recipients.length === 0) return;

    const cleanContent = message.replace(/<[^>]+>/g, '').slice(0, 80);
    const notifType = isAll ? 'mention_all' : 'mention';
    const title = isAll
      ? `📢 ${sender.name} đã thông báo đến toàn bộ kênh #${projectName}`
      : `🔔 ${sender.name} đã nhắc đến bạn trong #${projectName}`;

    const docs = recipients.map(recipientId => ({
      recipient: recipientId,
      sender: sender._id,
      senderName: sender.name,
      type: notifType,
      title,
      content: cleanContent,
      link: `/projects/${projectId}`,
      isRead: false
    }));

    const saved = await Notification.insertMany(docs);

    // Emit socket event to each recipient for real-time update
    for (const notif of saved) {
      io.to(`user:${notif.recipient.toString()}`).emit('new-notification', {
        _id: notif._id,
        type: notif.type,
        title: notif.title,
        content: notif.content,
        link: notif.link,
        senderName: notif.senderName,
        createdAt: notif.createdAt,
        isRead: false
      });
    }
  } catch (err) {
    console.error('[Notification] createMentionNotifications error:', err);
  }
};
