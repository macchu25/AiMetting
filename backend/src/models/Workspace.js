import mongoose from 'mongoose';

const workspaceSchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: true 
  },
  inviteCode: { 
    type: String, 
    unique: true, 
    required: true, 
    index: true 
  },
  owner: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  members: [{
    user: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'User', 
      required: true 
    },
    role: { 
      type: String, 
      enum: ['manager', 'guest'], 
      default: 'guest' 
    }
  }]
}, { timestamps: true });

export default mongoose.model('Workspace', workspaceSchema);
