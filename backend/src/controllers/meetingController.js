import Meeting from '../models/Meeting.js';
import Task from '../models/Task.js';
import { analyzeMeetingAudio } from '../services/gemini.js';
import PDFDocument from 'pdfkit';
import fs from 'fs';

// Create a meeting and analyze it using Gemini (Scoped to workspace)
export const uploadMeeting = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Please upload an audio file' });
    }

    const { title, participants, date } = req.body;
    const meetingDate = date ? new Date(date) : new Date();

    let fileBuffer;
    let mimeType = req.file.mimetype;

    if (req.file.buffer) {
      fileBuffer = req.file.buffer;
    } else {
      fileBuffer = await fs.promises.readFile(req.file.path);
    }

    // Create a processing meeting record immediately
    const meeting = new Meeting({
      title: title || 'Đang xử lý biên bản cuộc họp...',
      date: meetingDate,
      duration: 0,
      organizer: req.user.id,
      participants: typeof participants === 'string' ? participants.split(',').map(p => p.trim()) : participants || [],
      audioUrl: req.file.path ? `/uploads/${req.file.filename}` : null,
      transcript: [],
      summary: '',
      keyDecisions: [],
      status: 'processing',
      workspace: req.workspaceId
    });

    await meeting.save();

    // Respond immediately to prevent connection timeout (202 Accepted)
    res.status(202).json({
      message: 'Đang xử lý cuộc họp trong nền. Bạn sẽ nhận được thông báo khi hoàn thành.',
      meeting
    });

    // Run Gemini audio analysis and database writes in the background
    (async () => {
      try {
        const analysis = await analyzeMeetingAudio(fileBuffer, mimeType, meetingDate);

        // Update the meeting with analysis details
        meeting.title = title || analysis.title || 'Meeting Summary';
        meeting.duration = analysis.duration || 0;
        meeting.transcript = analysis.transcript || [];
        meeting.summary = analysis.summary || '';
        meeting.keyDecisions = analysis.keyDecisions || [];
        meeting.status = 'completed';

        await meeting.save();

        // Save Action Items (Tasks) linked to workspace
        if (analysis.actionItems && Array.isArray(analysis.actionItems)) {
          const taskPromises = analysis.actionItems.map(item => {
            return Task.create({
              description: item.description,
              meetingId: meeting._id,
              assignedTo: item.assignedTo || 'Unassigned',
              priority: item.priority || 'medium',
              deadline: item.deadline ? new Date(item.deadline) : null,
              status: 'todo',
              workspace: meeting.workspace
            });
          });
          await Promise.all(taskPromises);
        }

        // Emit Socket.IO event if io is attached to request
        if (req.io) {
          req.io.to(`ws:${meeting.workspace}`).emit('meeting-processed', {
            meetingId: meeting._id,
            status: 'completed',
            title: meeting.title
          });
        }
      } catch (bgError) {
        console.error('Background processing error for meeting:', meeting._id, bgError);
        meeting.status = 'failed';
        await meeting.save();

        if (req.io) {
          req.io.to(`ws:${meeting.workspace}`).emit('meeting-processed', {
            meetingId: meeting._id,
            status: 'failed',
            error: bgError.message
          });
        }
      }
    })();

  } catch (error) {
    console.error('Error in uploadMeeting controller:', error);
    res.status(500).json({ error: error.message });
  }
};

// Get all meetings for current active workspace
export const getMeetings = async (req, res) => {
  try {
    const meetings = await Meeting.find({ workspace: req.workspaceId }).sort({ date: -1 });
    res.json(meetings);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get meeting details (Scoped to workspace)
export const getMeetingDetails = async (req, res) => {
  try {
    const meeting = await Meeting.findOne({ _id: req.params.id, workspace: req.workspaceId });
    if (!meeting) {
      return res.status(404).json({ error: 'Meeting not found or access denied.' });
    }

    const tasks = await Task.find({ meetingId: meeting._id, workspace: req.workspaceId });
    res.json({ meeting, tasks });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Delete a meeting and its associated tasks (Requires role authorization)
export const deleteMeeting = async (req, res) => {
  try {
    const meeting = await Meeting.findOne({ _id: req.params.id, workspace: req.workspaceId });
    if (!meeting) {
      return res.status(404).json({ error: 'Meeting not found or access denied.' });
    }

    // Role check: Only Workspace Owner/Manager or original Meeting Organizer can delete
    if (req.userRole !== 'manager' && meeting.organizer.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Access denied. Only workspace managers or original meeting organizers can delete meetings.' });
    }

    await Meeting.findByIdAndDelete(meeting._id);
    await Task.deleteMany({ meetingId: meeting._id });

    res.json({ message: 'Meeting and associated tasks deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Export meeting minutes as a beautiful PDF (Scoped to workspace)
export const exportMeetingPDF = async (req, res) => {
  try {
    const meeting = await Meeting.findOne({ _id: req.params.id, workspace: req.workspaceId });
    if (!meeting) {
      return res.status(404).json({ error: 'Meeting not found or access denied.' });
    }

    const tasks = await Task.find({ meetingId: meeting._id, workspace: req.workspaceId });

    const doc = new PDFDocument({ margin: 50 });
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="Meeting_Minutes_${meeting.title.replace(/\s+/g, '_')}.pdf"`);
    
    doc.pipe(res);

    // Styling
    doc.fillColor('#1A202C').fontSize(24).text(meeting.title, { align: 'center' });
    doc.moveDown(0.5);
    doc.fontSize(10).fillColor('#718096').text(`Date: ${new Date(meeting.date).toLocaleDateString()}  |  Duration: ${meeting.duration} mins`, { align: 'center' });
    doc.moveDown(1.5);

    // Line break
    doc.strokeColor('#E2E8F0').lineWidth(1).moveTo(50, doc.y).lineTo(562, doc.y).stroke();
    doc.moveDown(1.5);

    // Summary Section
    doc.fillColor('#2D3748').fontSize(16).text('1. Executive Summary', { underline: true });
    doc.moveDown(0.5);
    doc.fillColor('#4A5568').fontSize(11).text(meeting.summary || 'No summary available.', { align: 'justify', lineGap: 4 });
    doc.moveDown(1.5);

    // Key Decisions Section
    doc.fillColor('#2D3748').fontSize(16).text('2. Key Decisions', { underline: true });
    doc.moveDown(0.5);
    if (meeting.keyDecisions && meeting.keyDecisions.length > 0) {
      meeting.keyDecisions.forEach((decision, index) => {
        doc.fillColor('#4A5568').fontSize(11).text(`${index + 1}. ${decision}`, { lineGap: 3 });
      });
    } else {
      doc.fillColor('#718096').fontSize(11).text('No key decisions recorded.');
    }
    doc.moveDown(1.5);

    // Action Items / Tasks Section
    doc.fillColor('#2D3748').fontSize(16).text('3. Action Items & Kanban Tasks', { underline: true });
    doc.moveDown(0.5);
    if (tasks && tasks.length > 0) {
      tasks.forEach((task, index) => {
        const deadlineStr = task.deadline ? new Date(task.deadline).toLocaleDateString() : 'No deadline';
        doc.fillColor('#4A5568').fontSize(11).text(
          `${index + 1}. ${task.description}`,
          { lineGap: 2 }
        );
        doc.fillColor('#718096').fontSize(9).text(
          `   Assignee: ${task.assignedTo}  |  Priority: ${task.priority.toUpperCase()}  |  Deadline: ${deadlineStr}  |  Status: ${task.status.toUpperCase()}`,
          { lineGap: 6 }
        );
      });
    } else {
      doc.fillColor('#718096').fontSize(11).text('No action items generated.');
    }

    doc.end();
  } catch (error) {
    console.error('Error generating PDF:', error);
    res.status(500).json({ error: error.message });
  }
};
