const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { signToken } = require('../utils/token');
const { ROLES } = require('../config/constants');

/**
 * POST /api/auth/register
 * Public registration is for students only. Wardens and admins are created by
 * an administrator, which prevents privilege escalation through sign-up.
 */
const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone, rollNumber, department, year } = req.body;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) throw ApiError.conflict('An account with this email already exists');

  const user = await User.create({
    name,
    email,
    password,
    phone,
    rollNumber,
    department,
    year,
    role: ROLES.STUDENT,
  });

  res.status(201).json({
    success: true,
    message: 'Your student account is ready',
    data: { token: signToken(user), user: user.toSafeJSON() },
  });
});

/** POST /api/auth/login */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

  // Deliberately vague: do not reveal whether the email exists.
  if (!user || !(await user.comparePassword(password))) {
    throw ApiError.unauthorized('Email or password is incorrect');
  }
  if (!user.isActive) {
    throw ApiError.forbidden('This account has been deactivated. Contact the hostel office.');
  }

  user.lastLoginAt = new Date();
  await user.save();

  res.json({
    success: true,
    message: `Welcome back, ${user.name.split(' ')[0]}`,
    data: { token: signToken(user), user: user.toSafeJSON() },
  });
});

/** GET /api/auth/me */
const me = asyncHandler(async (req, res) => {
  res.json({ success: true, data: { user: req.user.toSafeJSON() } });
});

/**
 * POST /api/auth/logout
 * JWTs are stateless, so logout is mostly a client-side token removal. The
 * endpoint exists so the frontend has one consistent place to call and so a
 * future token blocklist can be added without changing the UI.
 */
const logout = asyncHandler(async (req, res) => {
  res.json({ success: true, message: 'You have been signed out' });
});

/** PATCH /api/auth/password */
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+password');
  if (!user || !(await user.comparePassword(currentPassword))) {
    throw ApiError.badRequest('Your current password is incorrect');
  }

  user.password = newPassword;
  await user.save();

  res.json({ success: true, message: 'Password updated successfully' });
});

module.exports = { register, login, me, logout, changePassword };
