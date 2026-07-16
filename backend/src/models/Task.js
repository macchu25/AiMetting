import mongoose from 'mongoose';

const TaskSchema = new mongoose.Schema({
  description: { type: String, required: true },
  meetingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Meeting', required: true },
  assignedTo: { type: String, default: 'Unassigned' },
  priority: { type: String, enum: ['high', 'medium', 'low'], default: 'medium' },
  status: { type: String, enum: ['todo', 'in_progress', 'done'], default: 'todo' },
  deadline: { type: Date },
  workspace: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace' }
}, { timestamps: true });

export default mongoose.model('Task', TaskSchema);
