import crypto from 'crypto';
import Workspace from '../models/Workspace.js';

// Helper to generate a unique 8-character secure hex invite code
const generateUniqueInviteCode = async () => {
  let inviteCode = '';
  let exists = true;
  while (exists) {
    inviteCode = crypto.randomBytes(4).toString('hex').toUpperCase(); // 8 characters, secure
    const existing = await Workspace.findOne({ inviteCode });
    if (!existing) {
      exists = false;
    }
  }
  return inviteCode;
};

// Create a new workspace (Current user becomes Manager/Owner)
export const createWorkspace = async (req, res) => {
  const { name } = req.body;
  
  try {
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Workspace name is required.' });
    }

    const inviteCode = await generateUniqueInviteCode();
    
    const workspace = await Workspace.create({
      name: name.trim(),
      inviteCode,
      owner: req.user.id,
      members: [{
        user: req.user.id,
        role: 'manager'
      }]
    });

    res.status(201).json(workspace);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Join an existing workspace using a 6-character code (User joins as Guest)
export const joinWorkspace = async (req, res) => {
  const { inviteCode } = req.body;

  try {
    if (!inviteCode || !inviteCode.trim()) {
      return res.status(400).json({ error: 'Invite code is required.' });
    }

    const uppercaseCode = inviteCode.trim().toUpperCase();
    const workspace = await Workspace.findOne({ inviteCode: uppercaseCode });

    if (!workspace) {
      return res.status(404).json({ error: 'Workspace not found. Check your invite code.' });
    }

    // Check if user is already a member (owner or list member)
    const isOwner = workspace.owner.toString() === req.user.id;
    const isMember = workspace.members.some(m => m.user.toString() === req.user.id);

    if (isOwner || isMember) {
      return res.json({ 
        message: 'You are already a member of this workspace.', 
        workspace 
      });
    }

    // Add user as guest member
    workspace.members.push({
      user: req.user.id,
      role: 'guest'
    });

    await workspace.save();

    res.json({
      message: 'Successfully joined workspace.',
      workspace
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get all workspaces the user belongs to (either owner/manager or guest member)
export const getWorkspaces = async (req, res) => {
  try {
    const workspaces = await Workspace.find({
      $or: [
        { owner: req.user.id },
        { 'members.user': req.user.id }
      ]
    }).populate('owner', 'name email');

    res.json(workspaces);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get details of a single workspace including its members
export const getWorkspaceDetails = async (req, res) => {
  const { id } = req.params;
  try {
    const workspace = await Workspace.findById(id)
      .populate('owner', 'name email')
      .populate('members.user', 'name email');

    if (!workspace) {
      return res.status(404).json({ error: 'Workspace not found.' });
    }

    // Verify membership or ownership
    const isMember = workspace.owner.toString() === req.user.id || 
      workspace.members.some(m => {
        const memberUserId = m.user?._id ? m.user._id.toString() : m.user?.toString();
        return memberUserId === req.user.id;
      });

    if (!isMember) {
      return res.status(403).json({ error: 'Access denied to this workspace.' });
    }

    res.json(workspace);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
