import mongoose from 'mongoose';

const ChatHistorySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  meetingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Meeting' }, // Optional, can chat across all meetings
  message: { type: String, required: true },
  response: { type: String, required: true },
  workspace: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace' }
}, { timestamps: true });

export default mongoose.model('ChatHistory', ChatHistorySchema);
