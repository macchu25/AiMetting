import ChatHistory from '../models/ChatHistory.js';
import Meeting from '../models/Meeting.js';
import { chatWithMeetingContext } from '../services/gemini.js';

// Chat with meeting context (Scoped to workspace)
export const chatWithMeeting = async (req, res) => {
  const { message, meetingId } = req.body;
  const userId = req.user.id;

  try {
    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    let targetMeetings = [];

    if (meetingId) {
      // Find the specific meeting in the active workspace
      const meeting = await Meeting.findOne({ _id: meetingId, workspace: req.workspaceId });
      if (!meeting) {
        return res.status(404).json({ error: 'Meeting not found or unauthorized' });
      }
      targetMeetings = [meeting];
    } else {
      // Find all meetings inside this workspace
      targetMeetings = await Meeting.find({ workspace: req.workspaceId });
    }

    if (targetMeetings.length === 0) {
      return res.json({
        response: "Không tìm thấy cuộc họp nào trong không gian làm việc này. Hãy tải lên ghi âm cuộc họp để bắt đầu hỏi trợ lý AI."
      });
    }

    // Retrieve recent chat history in the workspace for context
    const chatHistory = await ChatHistory.find({
      workspace: req.workspaceId,
      ...(meetingId ? { meetingId } : {})
    }).sort({ createdAt: 1 }).limit(10);

    // Call AI service to get answer based on transcripts
    const response = await chatWithMeetingContext(message, chatHistory, targetMeetings);

    // Save chat message and response linked to workspace
    const newChat = await ChatHistory.create({
      userId,
      meetingId: meetingId || null,
      message,
      response,
      workspace: req.workspaceId
    });

    res.status(201).json(newChat);
  } catch (error) {
    console.error('Error in chat controller:', error);
    res.status(500).json({ error: error.message });
  }
};

// Retrieve chat history logs (Scoped to workspace)
export const getChatHistory = async (req, res) => {
  const { meetingId } = req.query;

  try {
    const history = await ChatHistory.find({
      workspace: req.workspaceId,
      ...(meetingId ? { meetingId } : { meetingId: null })
    }).sort({ createdAt: 1 });

    res.json(history);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
