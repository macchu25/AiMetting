import Workspace from '../models/Workspace.js';

export const workspaceMiddleware = async (req, res, next) => {
  let workspaceId = req.headers['x-workspace-id'];
  
  if (!workspaceId) {
    try {
      const defaultWorkspace = await Workspace.findOne({
        $or: [
          { owner: req.user.id },
          { 'members.user': req.user.id }
        ]
      });
      if (defaultWorkspace) {
        workspaceId = defaultWorkspace._id.toString();
      } else {
        return res.status(400).json({ error: 'Workspace ID is required in headers (X-Workspace-Id).' });
      }
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  }

  try {
    const workspace = await Workspace.findById(workspaceId);
    if (!workspace) {
      return res.status(404).json({ error: 'Workspace not found.' });
    }

    // Check if user is the owner (manager)
    const isOwner = workspace.owner.toString() === req.user.id;
    
    // Check if user is in the members list
    const memberRecord = workspace.members.find(m => m.user.toString() === req.user.id);

    if (!isOwner && !memberRecord) {
      return res.status(403).json({ error: 'Access denied. You are not a member of this workspace.' });
    }

    // Attach role and workspace details
    req.workspaceId = workspace._id;
    req.userRole = isOwner ? 'manager' : memberRecord.role;
    
    next();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
