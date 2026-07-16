import mongoose from 'mongoose';

const TranscriptSegmentSchema = new mongoose.Schema({
  speaker: { type: String, required: true },
  text: { type: String, required: true },
  start: { type: Number }, // start time in seconds
  end: { type: Number }   // end time in seconds
}, { _id: false });

const MeetingSchema = new mongoose.Schema({
  title: { type: String, required: true },
  date: { type: Date, default: Date.now },
  duration: { type: Number, default: 0 }, // in minutes
  organizer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  participants: [{ type: String }],
  audioUrl: { type: String },
  transcript: [TranscriptSegmentSchema],
  summary: { type: String },
  keyDecisions: [{ type: String }],
  status: { type: String, enum: ['processing', 'completed', 'failed'], default: 'completed' },
  workspace: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace' }
}, { timestamps: true });

export default mongoose.model('Meeting', MeetingSchema);
