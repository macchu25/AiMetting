import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
  recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  sender:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  senderName: { type: String, required: true },
  type: {
    type: String,
    enum: ['mention', 'mention_all', 'task_deadline', 'system'],
    required: true
  },
  title:   { type: String, required: true },
  content: { type: String, required: true },
  // Link the user is navigated to when clicking the notification
  link: { type: String, required: true },
  isRead: { type: Boolean, default: false, index: true }
}, { timestamps: true });

// Compound index for efficient queries per recipient
notificationSchema.index({ recipient: 1, createdAt: -1 });
notificationSchema.index({ recipient: 1, isRead: 1 });

export default mongoose.model('Notification', notificationSchema);
