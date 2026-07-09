import jwt from 'jsonwebtoken';
import User from '../models/User.js';

// Generate JWT token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '30d',
  });
};

// Email validation function for backend
const validateEmail = (email) => {
  // Trim leading and trailing spaces
  const trimmedEmail = email.trim();
  
  // Check if email is empty
  if (!trimmedEmail) {
    return { isValid: false, error: 'Email is required.' };
  }
  
  // Check if email contains spaces
  if (trimmedEmail !== email) {
    return { isValid: false, error: 'Email cannot contain spaces.' };
  }
  
  // Check if email contains any whitespace
  if (/\s/.test(email)) {
    return { isValid: false, error: 'Email cannot contain spaces.' };
  }
  
  // Validate Gmail format with regex: ^[A-Za-z0-9._-]+@gmail\.com$
  const gmailRegex = /^[A-Za-z0-9._-]+@gmail\.com$/;
  if (!gmailRegex.test(email)) {
    // Check if it ends with @gmail.com
    if (!email.endsWith('@gmail.com')) {
      return { isValid: false, error: 'Please enter a valid Gmail address ending with @gmail.com.' };
    }
    // If it ends with @gmail.com but doesn't match regex, it has invalid characters
    return { isValid: false, error: 'Email can only contain English letters, numbers, dots (.), underscores (_), and hyphens (-).' };
  }
  
  return { isValid: true, error: null };
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
export const registerUser = async (req, res) => {
  const { username, email, password, role } = req.body;

  try {
    // Backend email validation
    const emailValidation = validateEmail(email);
    if (!emailValidation.isValid) {
      return res.status(400).json({
        success: false,
        message: emailValidation.error,
      });
    }

    const userExists = await User.findOne({ $or: [{ email }, { username }] });

    if (userExists) {
      return res.status(400).json({
        success: false,
        message: 'User with this email or username already exists',
      });
    }

    // Default first registered user to Admin if they choose, otherwise default to Team Member
    // For this app, let's allow setting the role dynamically during registration for ease of setup/demo.
    const user = await User.create({
      username,
      email: email.toLowerCase().trim(),
      password,
      role: role || 'Team Member',
    });

    if (user) {
      res.status(201).json({
        success: true,
        data: {
          _id: user._id,
          username: user.username,
          email: user.email,
          role: user.role,
          profilePicture: user.profilePicture,
          token: generateToken(user._id),
        },
      });
    } else {
      res.status(400).json({ success: false, message: 'Invalid user data' });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Authenticate a user & get token
// @route   POST /api/auth/login
// @access  Public
export const loginUser = async (req, res) => {
  const { email, password } = req.body;

  try {
    // Find user by email or username, and include password
    const user = await User.findOne({
      $or: [{ email }, { username: email }],
    }).select('+password');

    if (user && (await user.matchPassword(password))) {
      if (!user.isActive) {
        return res.status(403).json({
          success: false,
          message: 'Your account is deactivated. Please contact an Admin.',
        });
      }

      res.json({
        success: true,
        data: {
          _id: user._id,
          username: user.username,
          email: user.email,
          role: user.role,
          profilePicture: user.profilePicture,
          token: generateToken(user._id),
        },
      });
    } else {
      res.status(401).json({ success: false, message: 'Invalid email/username or password' });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get user profile
// @route   GET /api/auth/profile
// @access  Private
export const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (user) {
      res.json({
        success: true,
        data: user,
      });
    } else {
      res.status(404).json({ success: false, message: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
export const updateUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (user) {
      user.username = req.body.username || user.username;
      
      // Validate email if it's being updated
      if (req.body.email && req.body.email !== user.email) {
        const emailValidation = validateEmail(req.body.email);
        if (!emailValidation.isValid) {
          return res.status(400).json({
            success: false,
            message: emailValidation.error,
          });
        }
        user.email = req.body.email.toLowerCase().trim();
      }
      
      if (req.body.profilePicture !== undefined) {
        user.profilePicture = req.body.profilePicture;
      }

      if (req.body.password) {
        user.password = req.body.password;
      }

      const updatedUser = await user.save();

      res.json({
        success: true,
        data: {
          _id: updatedUser._id,
          username: updatedUser.username,
          email: updatedUser.email,
          role: updatedUser.role,
          profilePicture: updatedUser.profilePicture,
          token: generateToken(updatedUser._id),
        },
      });
    } else {
      res.status(404).json({ success: false, message: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
