import mongoose from 'mongoose';

const DirectMessageSchema = new mongoose.Schema({
  conversationId: { type: String, required: true, index: true }, // sorted([userId1, userId2]).join('_')
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  receiver: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  workspaceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace', required: true },
  message: { type: String, required: true },
  read: { type: Boolean, default: false },
}, { timestamps: true });

DirectMessageSchema.index({ conversationId: 1, createdAt: -1 });

export default mongoose.model('DirectMessage', DirectMessageSchema);
