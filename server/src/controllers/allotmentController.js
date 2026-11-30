const Allotment = require('../models/Allotment');
const User = require('../models/User');
const Room = require('../models/Room');
const RoomChangeRequest = require('../models/RoomChangeRequest');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const {
  ROLES,
  ALLOTMENT_STATUS,
  ROOM_CHANGE_STATUS,
  NOTIFICATION_TYPES,
} = require('../config/constants');
const {
  getPagination,
  getSort,
  paginationMeta,
  searchRegex,
} = require('../utils/query');
const { activateAllotment, releaseBed } = require('../services/roomService');
const {
  createNotification,
  notifyRole,
  safeNotify,
} = require('../services/notificationService');

const POPULATE = [
  { path: 'student', select: 'name email rollNumber department year phone' },
  {
    path: 'room',
    select: 'hostel block floor roomNumber type capacity occupiedBeds status',
  },
  { path: 'reviewedBy', select: 'name role' },
];

const roomLabel = (room) =>
  room ? `${room.hostel}, ${room.block}-${room.roomNumber}` : 'the hostel';

/**
 * POST /api/allotments
 * A student applies once. They cannot apply again while an application is
 * pending or while they already live in a room (they should request a change).
 */
const applyForRoom = asyncHandler(async (req, res) => {
  const existing = await Allotment.findOne({
    student: req.user._id,
    status: { $in: [ALLOTMENT_STATUS.PENDING, ALLOTMENT_STATUS.ACTIVE] },
  });

  if (existing) {
    throw ApiError.conflict(
      existing.status === ALLOTMENT_STATUS.ACTIVE
        ? 'You already have a room. Use "Request a room change" if you need to move.'
        : 'You already have a pending application. Please wait for the warden to review it.'
    );
  }

  const rawPrefs = req.body.preferences || {};
  const preferences = {};
  if (rawPrefs.hostel) preferences.hostel = rawPrefs.hostel;
  if (rawPrefs.block) preferences.block = String(rawPrefs.block).toUpperCase();
  if (rawPrefs.floor !== undefined && rawPrefs.floor !== '') {
    preferences.floor = Number(rawPrefs.floor);
  }
  if (rawPrefs.type) preferences.type = rawPrefs.type;

  const allotment = await Allotment.create({
    student: req.user._id,
    preferences,
    note: req.body.note,
    appliedAt: new Date(),
  });

  await safeNotify(() =>
    notifyRole(ROLES.WARDEN, {
      type: NOTIFICATION_TYPES.ALLOTMENT,
      title: 'New room application',
      message: `${req.user.name} (${req.user.rollNumber || 'student'}) has applied for a room.`,
      link: '/warden/allotments',
      meta: { allotmentId: allotment._id },
    })
  );

  const populated = await Allotment.findById(allotment._id).populate(POPULATE);

  res.status(201).json({
    success: true,
    message: 'Application submitted. The warden will review it shortly.',
    data: { allotment: populated },
  });
});

/** GET /api/allotments - scoped by role. */
const listAllotments = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};

  if (req.user.role === ROLES.STUDENT) {
    filter.student = req.user._id;
  } else if (req.query.studentId) {
    filter.student = req.query.studentId;
  }

  if (req.query.status) filter.status = req.query.status;
  if (req.query.academicYear) filter.academicYear = req.query.academicYear;

  const and = [];

  if (req.query.search) {
    const rx = searchRegex(req.query.search);
    const [students, rooms] = await Promise.all([
      User.find({ $or: [{ name: rx }, { email: rx }, { rollNumber: rx }] })
        .select('_id')
        .lean(),
      Room.find({ $or: [{ roomNumber: rx }, { hostel: rx }, { block: rx }] })
        .select('_id')
        .lean(),
    ]);
    and.push({
      $or: [
        { student: { $in: students.map((s) => s._id) } },
        { room: { $in: rooms.map((r) => r._id) } },
      ],
    });
  }

  if (req.query.hostel) {
    const roomIds = await Room.find({ hostel: req.query.hostel }).distinct('_id');
    and.push({ room: { $in: roomIds } });
  }

  if (and.length) filter.$and = and;

  const sort = getSort(
    req.query.sort,
    ['createdAt', 'appliedAt', 'reviewedAt', 'status', 'bedNumber'],
    '-createdAt'
  );

  const [allotments, total] = await Promise.all([
    Allotment.find(filter).populate(POPULATE).sort(sort).skip(skip).limit(limit),
    Allotment.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: allotments,
    pagination: paginationMeta(total, page, limit),
  });
});

/** GET /api/allotments/me */
const getMyAllotment = asyncHandler(async (req, res) => {
  const [active, pending, history] = await Promise.all([
    Allotment.findOne({ student: req.user._id, status: ALLOTMENT_STATUS.ACTIVE }).populate(
      POPULATE
    ),
    Allotment.findOne({ student: req.user._id, status: ALLOTMENT_STATUS.PENDING }).populate(
      POPULATE
    ),
    Allotment.find({ student: req.user._id })
      .populate(POPULATE)
      .sort('-createdAt')
      .limit(10),
  ]);

  res.json({ success: true, data: { active, pending, history } });
});

/** GET /api/allotments/:id */
const getAllotment = asyncHandler(async (req, res) => {
  const allotment = await Allotment.findById(req.params.id).populate(POPULATE);
  if (!allotment) throw ApiError.notFound('Allotment not found');

  if (
    req.user.role === ROLES.STUDENT &&
    !allotment.student._id.equals(req.user._id)
  ) {
    throw ApiError.forbidden('You can only view your own allotment');
  }

  res.json({ success: true, data: { allotment } });
});

/**
 * PATCH /api/allotments/:id/approve
 * Warden/admin approves. The service atomically reserves a bed, so two
 * simultaneous approvals can never exceed the room's capacity.
 */
const approveAllotment = asyncHandler(async (req, res) => {
  const allotment = await Allotment.findById(req.params.id);
  if (!allotment) throw ApiError.notFound('Allotment not found');

  if (allotment.status !== ALLOTMENT_STATUS.PENDING) {
    throw ApiError.conflict(`This application is already ${allotment.status}`);
  }

  const student = await User.findById(allotment.student);
  if (!student || !student.isActive) {
    throw ApiError.conflict('This student account is inactive');
  }

  await activateAllotment(allotment, {
    roomId: req.body.roomId,
    bedNumber: req.body.bedNumber,
    reviewedBy: req.user._id,
    remark: req.body.remark,
  });

  const populated = await Allotment.findById(allotment._id).populate(POPULATE);

  await safeNotify(() =>
    createNotification({
      user: student._id,
      type: NOTIFICATION_TYPES.ALLOTMENT,
      title: 'Your room has been allotted',
      message: `You have been allotted ${roomLabel(populated.room)}, bed ${populated.bedNumber}.`,
      link: '/student/allotment',
      meta: { allotmentId: populated._id },
    })
  );

  res.json({
    success: true,
    message: `Room allotted to ${student.name}`,
    data: { allotment: populated },
  });
});

/** PATCH /api/allotments/:id/reject */
const rejectAllotment = asyncHandler(async (req, res) => {
  const allotment = await Allotment.findById(req.params.id);
  if (!allotment) throw ApiError.notFound('Allotment not found');

  if (allotment.status !== ALLOTMENT_STATUS.PENDING) {
    throw ApiError.conflict(`This application is already ${allotment.status}`);
  }

  allotment.status = ALLOTMENT_STATUS.REJECTED;
  allotment.remark = req.body.reason;
  allotment.reviewedBy = req.user._id;
  allotment.reviewedAt = new Date();
  await allotment.save();

  await safeNotify(() =>
    createNotification({
      user: allotment.student,
      type: NOTIFICATION_TYPES.ALLOTMENT,
      title: 'Room application declined',
      message: `Your room application was declined: ${req.body.reason}`,
      link: '/student/allotment',
      meta: { allotmentId: allotment._id },
    })
  );

  res.json({
    success: true,
    message: 'Application rejected and the student has been notified',
    data: { allotment },
  });
});

/** PATCH /api/allotments/:id/cancel - student withdraws a pending application. */
const cancelAllotment = asyncHandler(async (req, res) => {
  const allotment = await Allotment.findById(req.params.id);
  if (!allotment) throw ApiError.notFound('Allotment not found');

  if (!allotment.student.equals(req.user._id) && req.user.role === ROLES.STUDENT) {
    throw ApiError.forbidden('You can only cancel your own application');
  }
  if (allotment.status !== ALLOTMENT_STATUS.PENDING) {
    throw ApiError.conflict('Only pending applications can be cancelled');
  }

  allotment.status = ALLOTMENT_STATUS.CANCELLED;
  allotment.remark = 'Withdrawn by student';
  await allotment.save();

  res.json({ success: true, message: 'Application withdrawn', data: { allotment } });
});

/**
 * PATCH /api/allotments/:id/vacate
 * Frees the bed and cancels any pending room-change request for that student.
 */
const vacateAllotment = asyncHandler(async (req, res) => {
  const allotment = await Allotment.findById(req.params.id).populate(POPULATE);
  if (!allotment) throw ApiError.notFound('Allotment not found');

  if (
    req.user.role === ROLES.STUDENT &&
    !allotment.student._id.equals(req.user._id)
  ) {
    throw ApiError.forbidden('You can only vacate your own room');
  }
  if (allotment.status !== ALLOTMENT_STATUS.ACTIVE) {
    throw ApiError.conflict('Only an active allotment can be vacated');
  }

  allotment.status = ALLOTMENT_STATUS.VACATED;
  allotment.vacatedAt = new Date();
  if (req.body.remark) allotment.remark = req.body.remark;
  await allotment.save();

  await releaseBed(allotment.room._id);

  await RoomChangeRequest.updateMany(
    { student: allotment.student._id, status: ROOM_CHANGE_STATUS.PENDING },
    {
      $set: {
        status: ROOM_CHANGE_STATUS.CANCELLED,
        reviewRemark: 'Cancelled automatically because the student vacated their room',
      },
    }
  );

  await safeNotify(() =>
    notifyRole(ROLES.WARDEN, {
      type: NOTIFICATION_TYPES.ALLOTMENT,
      title: 'Room vacated',
      message: `${allotment.student.name} vacated ${roomLabel(allotment.room)}.`,
      link: '/warden/allotments',
      meta: { allotmentId: allotment._id },
    })
  );

  res.json({
    success: true,
    message: 'Room vacated. The bed is now available.',
    data: { allotment },
  });
});

module.exports = {
  applyForRoom,
  listAllotments,
  getMyAllotment,
  getAllotment,
  approveAllotment,
  rejectAllotment,
  cancelAllotment,
  vacateAllotment,
};
