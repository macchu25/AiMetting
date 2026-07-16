import User from '../models/User.js';
import jwt from 'jsonwebtoken';

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'super_secret_jwt_key_for_meeting_companion', {
    expiresIn: '30d'
  });
};

export const register = async (req, res) => {
  const { name, email, password } = req.body;
  try {
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Please provide all fields' });
    }

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ error: 'User already exists' });
    }

    const user = await User.create({ name, email, password });
    res.status(201).json({
      token: generateToken(user._id),
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        statusText: user.statusText || '',
        statusEmoji: user.statusEmoji || ''
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const login = async (req, res) => {
  const { email, password } = req.body;
  try {
    if (!email || !password) {
      return res.status(400).json({ error: 'Please provide email and password' });
    }

    const user = await User.findOne({ email });
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    res.json({
      token: generateToken(user._id),
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        statusText: user.statusText || '',
        statusEmoji: user.statusEmoji || '',
        isAway: user.isAway || false
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const updateProfile = async (req, res) => {
  const { name, email, password, statusText, statusEmoji, isAway } = req.body;
  console.log('[DEBUG updateProfile] req.body:', { name, email, statusText, statusEmoji, isAway });
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (name) user.name = name;
    
    if (email && email !== user.email) {
      const emailExists = await User.findOne({ email });
      if (emailExists) {
        return res.status(400).json({ error: 'Email already in use' });
      }
      user.email = email;
    }

    if (password) {
      user.password = password;
    }

    // Save status details if supplied in payload
    if (statusText !== undefined) user.statusText = statusText;
    if (statusEmoji !== undefined) user.statusEmoji = statusEmoji;
    if (isAway !== undefined) user.isAway = isAway;

    await user.save();
    
    // Broadcast status change real-time via Socket.IO
    if (req.io) {
      req.io.emit('user-status-updated', {
        userId: user._id,
        statusText: user.statusText,
        statusEmoji: user.statusEmoji,
        isAway: user.isAway
      });
    }

    res.json({
      message: 'Profile updated successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        statusText: user.statusText || '',
        statusEmoji: user.statusEmoji || '',
        isAway: user.isAway || false
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
