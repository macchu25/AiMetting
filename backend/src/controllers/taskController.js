import Task from '../models/Task.js';
import Meeting from '../models/Meeting.js';

// Get all tasks for the current active workspace
export const getTasks = async (req, res) => {
  try {
    const tasks = await Task.find({ workspace: req.workspaceId })
      .populate('meetingId', 'title')
      .sort({ createdAt: -1 });
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Create a task manually for a meeting (Scoped to workspace)
export const createTask = async (req, res) => {
  const { description, meetingId, assignedTo, priority, deadline, status } = req.body;
  try {
    // Check if meeting exists and belongs to this active workspace
    const meeting = await Meeting.findOne({ _id: meetingId, workspace: req.workspaceId });
    if (!meeting) {
      return res.status(404).json({ error: 'Meeting not found or unauthorized access.' });
    }

    const task = await Task.create({
      description,
      meetingId,
      assignedTo: assignedTo || 'Unassigned',
      priority: priority || 'medium',
      deadline: deadline ? new Date(deadline) : null,
      status: status || 'todo',
      workspace: req.workspaceId
    });

    res.status(201).json(task);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Update task details (Scoped to workspace)
export const updateTask = async (req, res) => {
  const { id } = req.params;
  const { description, assignedTo, priority, deadline, status } = req.body;
  try {
    const task = await Task.findOne({ _id: id, workspace: req.workspaceId }).populate('meetingId');
    if (!task) {
      return res.status(404).json({ error: 'Task not found or access denied.' });
    }

    if (description !== undefined) task.description = description;
    if (assignedTo !== undefined) task.assignedTo = assignedTo;
    if (priority !== undefined) task.priority = priority;
    if (deadline !== undefined) task.deadline = deadline ? new Date(deadline) : null;
    if (status !== undefined) task.status = status;

    await task.save();
    res.json(task);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Delete a task (Scoped to workspace)
export const deleteTask = async (req, res) => {
  const { id } = req.params;
  try {
    const task = await Task.findOne({ _id: id, workspace: req.workspaceId });
    if (!task) {
      return res.status(404).json({ error: 'Task not found or access denied.' });
    }

    await Task.findByIdAndDelete(id);
    res.json({ message: 'Task deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
