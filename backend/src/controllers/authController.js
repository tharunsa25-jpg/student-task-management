const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { addLog } = require('../services/logService');

const generateToken = (id, role) => {
  return jwt.sign({ id, role }, process.env.JWT_SECRET || 'fallback_dev_secret', {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

const formatUserResponse = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role || 'STUDENT',
  isActive: user.isActive !== false,
  lastActive: user.lastActive,
  studentId: user.studentId,
  employeeId: user.employeeId,
  department: user.department,
  semester: user.semester,
  avatarColor: user.avatarColor,
  createdAt: user.createdAt,
});

// @desc    Public student registration (strictly forces STUDENT role)
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res, next) => {
  try {
    const { name, email, password, studentId, department, semester } = req.body;

    if (!name || !email || !password) {
      res.status(400);
      return next(new Error('Name, email, and password are required'));
    }

    if (password.length < 6) {
      res.status(400);
      return next(new Error('Password must be at least 6 characters long'));
    }

    const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
    if (existingUser) {
      res.status(409);
      return next(new Error('An account with this email already exists'));
    }

    // Security: never allow public registration to assign ADMIN or TEACHER roles
    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      role: 'STUDENT',
      studentId: studentId || '',
      department: department || 'Computer Science',
      semester: semester || 'Semester 6',
      lastActive: new Date(),
    });

    const token = generateToken(user._id, user.role);
    addLog('SUCCESS', 'AUTH', `New student registered: ${user.email}`);

    res.status(201).json({
      success: true,
      message: 'Student account registered successfully',
      token,
      user: formatUserResponse(user),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Authenticate user & get JWT
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400);
      return next(new Error('Email and password are required'));
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user) {
      addLog('WARN', 'AUTH', `Failed login attempt for unknown email: ${email}`);
      res.status(401);
      return next(new Error('Invalid email or password'));
    }

    if (user.isActive === false) {
      res.status(403);
      return next(new Error('Account is deactivated. Contact an administrator.'));
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      addLog('WARN', 'AUTH', `Failed login attempt (wrong password) for: ${user.email}`);
      res.status(401);
      return next(new Error('Invalid email or password'));
    }

    user.lastActive = new Date();
    await user.save({ validateBeforeSave: false });

    const token = generateToken(user._id, user.role);
    addLog('INFO', 'AUTH', `User logged in: ${user.email} (${user.role})`);

    res.json({
      success: true,
      message: 'Login successful',
      token,
      user: formatUserResponse(user),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Dedicated Teacher / Admin portal login
// @route   POST /api/auth/faculty-login
// @access  Public (restricted to TEACHER and ADMIN accounts)
const facultyLogin = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400);
      return next(new Error('Email and password are required'));
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user) {
      addLog('WARN', 'AUTH', `Failed faculty portal login for: ${email}`);
      res.status(401);
      return next(new Error('Invalid faculty or administrator credentials'));
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      addLog('WARN', 'AUTH', `Failed faculty portal password for: ${user.email}`);
      res.status(401);
      return next(new Error('Invalid faculty or administrator credentials'));
    }

    if (!['TEACHER', 'ADMIN'].includes(user.role)) {
      addLog('WARN', 'AUTH', `Student ${user.email} attempted faculty portal login`);
      res.status(403);
      return next(new Error('Access denied: this portal is restricted to Teacher and Admin accounts'));
    }

    if (user.isActive === false) {
      res.status(403);
      return next(new Error('Account is deactivated.'));
    }

    user.lastActive = new Date();
    await user.save({ validateBeforeSave: false });

    const token = generateToken(user._id, user.role);
    addLog('INFO', 'AUTH', `Faculty/Admin logged in: ${user.email} (${user.role})`);

    res.json({
      success: true,
      message: `${user.role} login successful`,
      token,
      user: formatUserResponse(user),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current logged-in profile
// @route   GET /api/auth/profile
// @access  Private
const getProfile = async (req, res) => {
  res.json({
    success: true,
    user: formatUserResponse(req.user),
  });
};

// @desc    Update profile
// @route   PUT /api/auth/profile
// @access  Private
const updateProfile = async (req, res, next) => {
  try {
    const { name, studentId, department, semester, avatarColor, currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user._id).select('+password');
    if (!user) {
      res.status(404);
      return next(new Error('User not found'));
    }

    if (name !== undefined) {
      if (!name.trim() || name.trim().length < 2) {
        res.status(400);
        return next(new Error('Name must be at least 2 characters'));
      }
      user.name = name.trim();
    }
    if (studentId !== undefined) user.studentId = studentId.trim();
    if (department !== undefined) user.department = department.trim();
    if (semester !== undefined) user.semester = semester.trim();
    if (avatarColor !== undefined) user.avatarColor = avatarColor;

    if (newPassword) {
      if (!currentPassword) {
        res.status(400);
        return next(new Error('Current password is required to set a new password'));
      }
      const isMatch = await user.matchPassword(currentPassword);
      if (!isMatch) {
        res.status(401);
        return next(new Error('Current password is incorrect'));
      }
      if (newPassword.length < 6) {
        res.status(400);
        return next(new Error('New password must be at least 6 characters'));
      }
      user.password = newPassword;
    }

    const updatedUser = await user.save();

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: formatUserResponse(updatedUser),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  registerUser,
  loginUser,
  facultyLogin,
  getProfile,
  updateProfile,
  formatUserResponse,
};
