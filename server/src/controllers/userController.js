const User = require('../models/User');
const Allotment = require('../models/Allotment');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ROLES, ALLOTMENT_STATUS } = require('../config/constants');
const {
  getPagination,
  getSort,
  paginationMeta,
  searchRegex,
} = require('../utils/query');

/**
 * GET /api/users
 * Admin-only directory with search, role filter, sort and pagination.
 */
const listUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};

  if (req.query.role) filter.role = req.query.role;
  if (req.query.isActive !== undefined) filter.isActive = req.query.isActive;
  if (req.query.hostel) filter.hostel = req.query.hostel;

  if (req.query.search) {
    const rx = searchRegex(req.query.search);
    filter.$or = [{ name: rx }, { email: rx }, { rollNumber: rx }];
  }

  const sort = getSort(
    req.query.sort,
    ['name', 'email', 'role', 'createdAt', 'lastLoginAt', 'isActive'],
    'name'
  );

  const [users, total] = await Promise.all([
    User.find(filter).sort(sort).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: users,
    pagination: paginationMeta(total, page, limit),
  });
});

/** GET /api/users/:id - includes the student's current room when relevant. */
const getUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound('User not found');

  const activeAllotment =
    user.role === ROLES.STUDENT
      ? await Allotment.findOne({
          student: user._id,
          status: ALLOTMENT_STATUS.ACTIVE,
        }).populate('room', 'hostel block floor roomNumber type')
      : null;

  res.json({ success: true, data: { user, activeAllotment } });
});

/** POST /api/users - admin creates a warden, student or another admin. */
const createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role, phone, rollNumber, department, year, hostel } =
    req.body;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) throw ApiError.conflict('An account with this email already exists');

  const user = await User.create({
    name,
    email,
    password,
    role: role || ROLES.STUDENT,
    phone,
    rollNumber,
    department,
    year,
    hostel,
  });

  res.status(201).json({
    success: true,
    message: `${user.name} has been added as a ${user.role}`,
    data: { user },
  });
});

/** PATCH /api/users/:id - admin edit, including optional password reset. */
const updateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound('User not found');

  const isSelf = user._id.equals(req.user._id);

  if (isSelf && req.body.role && req.body.role !== user.role) {
    throw ApiError.badRequest('You cannot change your own role');
  }
  if (isSelf && req.body.isActive === false) {
    throw ApiError.badRequest('You cannot deactivate your own account');
  }

  // Never allow the final active admin to be demoted or deactivated.
  const losingAdmin =
    user.role === ROLES.ADMIN &&
    ((req.body.role && req.body.role !== ROLES.ADMIN) || req.body.isActive === false);

  if (losingAdmin) {
    const activeAdmins = await User.countDocuments({
      role: ROLES.ADMIN,
      isActive: true,
    });
    if (activeAdmins <= 1) {
      throw ApiError.badRequest('At least one active administrator must remain');
    }
  }

  if (req.body.email && req.body.email.toLowerCase() !== user.email) {
    const exists = await User.findOne({ email: req.body.email.toLowerCase() });
    if (exists) throw ApiError.conflict('An account with this email already exists');
  }

  const editable = [
    'name',
    'email',
    'role',
    'phone',
    'rollNumber',
    'department',
    'year',
    'hostel',
    'isActive',
  ];

  editable.forEach((field) => {
    if (req.body[field] !== undefined) user[field] = req.body[field];
  });

  if (req.body.password) user.password = req.body.password;

  await user.save();

  res.json({
    success: true,
    message: 'Account updated',
    data: { user },
  });
});

/** PATCH /api/users/profile - a signed-in user edits their own details. */
const updateProfile = asyncHandler(async (req, res) => {
  const editable = ['name', 'phone', 'department', 'year'];

  editable.forEach((field) => {
    if (req.body[field] !== undefined) req.user[field] = req.body[field];
  });

  await req.user.save();

  res.json({
    success: true,
    message: 'Profile updated',
    data: { user: req.user.toSafeJSON() },
  });
});

/**
 * DELETE /api/users/:id
 * Accounts are soft-deleted (isActive = false) so past allotments and
 * complaints keep a valid author reference for the audit trail.
 */
const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound('User not found');

  if (user._id.equals(req.user._id)) {
    throw ApiError.badRequest('You cannot deactivate your own account');
  }

  if (user.role === ROLES.ADMIN) {
    const activeAdmins = await User.countDocuments({
      role: ROLES.ADMIN,
      isActive: true,
    });
    if (activeAdmins <= 1) {
      throw ApiError.badRequest('At least one active administrator must remain');
    }
  }

  if (user.role === ROLES.STUDENT) {
    const active = await Allotment.findOne({
      student: user._id,
      status: ALLOTMENT_STATUS.ACTIVE,
    });
    if (active) {
      throw ApiError.conflict(
        'This student still has an active room allotment. Vacate it before deactivating the account.'
      );
    }
  }

  user.isActive = false;
  await user.save();

  res.json({ success: true, message: `${user.name} has been deactivated` });
});

module.exports = {
  listUsers,
  getUser,
  createUser,
  updateUser,
  updateProfile,
  deleteUser,
};
