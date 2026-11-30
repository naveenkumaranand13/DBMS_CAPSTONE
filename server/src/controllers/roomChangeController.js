const RoomChangeRequest = require('../models/RoomChangeRequest');
const Allotment = require('../models/Allotment');
const User = require('../models/User');
const Room = require('../models/Room');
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
  { path: 'student', select: 'name email rollNumber department year' },
  { path: 'fromRoom', select: 'hostel block floor roomNumber type' },
  { path: 'toRoom', select: 'hostel block floor roomNumber type' },
  { path: 'reviewedBy', select: 'name role' },
];

const roomLabel = (room) =>
  room ? `${room.hostel}, ${room.block}-${room.roomNumber}` : 'your room';

/** POST /api/room-changes */
const createRequest = asyncHandler(async (req, res) => {
  const active = await Allotment.findOne({
    student: req.user._id,
    status: ALLOTMENT_STATUS.ACTIVE,
  }).populate('room', 'hostel block floor roomNumber type');

  if (!active || !active.room) {
    throw ApiError.badRequest(
      'You need an active room allotment before requesting a room change'
    );
  }

  const existing = await RoomChangeRequest.findOne({
    student: req.user._id,
    status: ROOM_CHANGE_STATUS.PENDING,
  });
  if (existing) {
    throw ApiError.conflict('You already have a room change request awaiting review');
  }

  const rawPrefs = req.body.preferences || {};
  const preferences = {};
  if (rawPrefs.hostel) preferences.hostel = rawPrefs.hostel;
  if (rawPrefs.block) preferences.block = String(rawPrefs.block).toUpperCase();
  if (rawPrefs.floor !== undefined && rawPrefs.floor !== '') {
    preferences.floor = Number(rawPrefs.floor);
  }
  if (rawPrefs.type) preferences.type = rawPrefs.type;

  const request = await RoomChangeRequest.create({
    student: req.user._id,
    allotment: active._id,
    fromRoom: active.room._id,
    preferences,
    reason: req.body.reason,
  });

  await safeNotify(() =>
    notifyRole(ROLES.WARDEN, {
      type: NOTIFICATION_TYPES.ROOM_CHANGE,
      title: 'New room change request',
      message: `${req.user.name} wants to move from ${roomLabel(active.room)}.`,
      link: '/warden/room-changes',
      meta: { requestId: request._id },
    })
  );

  const populated = await RoomChangeRequest.findById(request._id).populate(POPULATE);

  res.status(201).json({
    success: true,
    message: 'Room change request submitted',
    data: { request: populated },
  });
});

/** GET /api/room-changes */
const listRequests = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};

  if (req.user.role === ROLES.STUDENT) filter.student = req.user._id;
  if (req.query.status) filter.status = req.query.status;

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
    const roomIds = rooms.map((r) => r._id);
    and.push({
      $or: [
        { student: { $in: students.map((s) => s._id) } },
        { fromRoom: { $in: roomIds } },
        { toRoom: { $in: roomIds } },
      ],
    });
  }

  if (and.length) filter.$and = and;

  const sort = getSort(
    req.query.sort,
    ['createdAt', 'reviewedAt', 'status'],
    '-createdAt'
  );

  const [requests, total] = await Promise.all([
    RoomChangeRequest.find(filter)
      .populate(POPULATE)
      .sort(sort)
      .skip(skip)
      .limit(limit),
    RoomChangeRequest.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: requests,
    pagination: paginationMeta(total, page, limit),
  });
});

/** GET /api/room-changes/:id */
const getRequest = asyncHandler(async (req, res) => {
  const request = await RoomChangeRequest.findById(req.params.id).populate(POPULATE);
  if (!request) throw ApiError.notFound('Room change request not found');

  if (
    req.user.role === ROLES.STUDENT &&
    !request.student._id.equals(req.user._id)
  ) {
    throw ApiError.forbidden('You can only view your own requests');
  }

  res.json({ success: true, data: { request } });
});

/**
 * PATCH /api/room-changes/:id/approve
 * 1. reserve a bed in the new room,
 * 2. create a fresh active allotment,
 * 3. mark the old allotment transferred and free its bed,
 * 4. close the request.
 */
const approveRequest = asyncHandler(async (req, res) => {
  const request = await RoomChangeRequest.findById(req.params.id).populate(POPULATE);
  if (!request) throw ApiError.notFound('Room change request not found');

  if (request.status !== ROOM_CHANGE_STATUS.PENDING) {
    throw ApiError.conflict(`This request is already ${request.status}`);
  }

  const oldAllotment = await Allotment.findById(request.allotment);
  if (!oldAllotment || oldAllotment.status !== ALLOTMENT_STATUS.ACTIVE) {
    throw ApiError.conflict(
      'The original allotment is no longer active, so this request cannot be approved'
    );
  }

  const newAllotment = new Allotment({
    student: request.student._id,
    preferences: request.preferences,
    note: `Room change: ${request.reason}`.slice(0, 500),
    appliedAt: new Date(),
  });

  try {
    await activateAllotment(newAllotment, {
      roomId: req.body.roomId,
      bedNumber: req.body.bedNumber,
      reviewedBy: req.user._id,
      remark: req.body.remark,
      skipExistingCheck: true,
      excludeRoomId: oldAllotment.room,
    });

    oldAllotment.status = ALLOTMENT_STATUS.TRANSFERRED;
    oldAllotment.vacatedAt = new Date();
    oldAllotment.remark = `Transferred to ${roomLabel(
      await Room.findById(newAllotment.room).lean()
    )}`;
    await oldAllotment.save();

    await releaseBed(oldAllotment.room);

    request.status = ROOM_CHANGE_STATUS.APPROVED;
    request.toRoom = newAllotment.room;
    request.newAllotment = newAllotment._id;
    request.reviewedBy = req.user._id;
    request.reviewedAt = new Date();
    if (req.body.remark) request.reviewRemark = req.body.remark;
    await request.save();
  } catch (error) {
    // Roll back the new allotment if anything after the reservation failed.
    if (newAllotment._id) {
      try {
        await Allotment.deleteOne({ _id: newAllotment._id });
        await releaseBed(newAllotment.room);
      } catch (rollbackError) {
        console.error('[room-change] rollback failed:', rollbackError.message);
      }
    }
    throw error;
  }

  const populated = await RoomChangeRequest.findById(request._id).populate(POPULATE);
  const newRoom = populated.toRoom;

  await safeNotify(() =>
    createNotification({
      user: request.student._id,
      type: NOTIFICATION_TYPES.ROOM_CHANGE,
      title: 'Room change approved',
      message: `You have been moved to ${roomLabel(newRoom)}, bed ${newAllotment.bedNumber}.`,
      link: '/student/allotment',
      meta: { requestId: request._id, allotmentId: newAllotment._id },
    })
  );

  res.json({
    success: true,
    message: `Room changed to ${roomLabel(newRoom)}`,
    data: { request: populated },
  });
});

/** PATCH /api/room-changes/:id/reject */
const rejectRequest = asyncHandler(async (req, res) => {
  const request = await RoomChangeRequest.findById(req.params.id);
  if (!request) throw ApiError.notFound('Room change request not found');

  if (request.status !== ROOM_CHANGE_STATUS.PENDING) {
    throw ApiError.conflict(`This request is already ${request.status}`);
  }

  request.status = ROOM_CHANGE_STATUS.REJECTED;
  request.reviewRemark = req.body.reviewRemark;
  request.reviewedBy = req.user._id;
  request.reviewedAt = new Date();
  await request.save();

  await safeNotify(() =>
    createNotification({
      user: request.student,
      type: NOTIFICATION_TYPES.ROOM_CHANGE,
      title: 'Room change declined',
      message: `Your room change request was declined: ${req.body.reviewRemark}`,
      link: '/student/room-change',
      meta: { requestId: request._id },
    })
  );

  res.json({
    success: true,
    message: 'Request rejected and the student has been notified',
    data: { request },
  });
});

/** PATCH /api/room-changes/:id/cancel */
const cancelRequest = asyncHandler(async (req, res) => {
  const request = await RoomChangeRequest.findById(req.params.id);
  if (!request) throw ApiError.notFound('Room change request not found');

  if (!request.student.equals(req.user._id)) {
    throw ApiError.forbidden('You can only cancel your own request');
  }
  if (request.status !== ROOM_CHANGE_STATUS.PENDING) {
    throw ApiError.conflict('Only pending requests can be cancelled');
  }

  request.status = ROOM_CHANGE_STATUS.CANCELLED;
  request.reviewRemark = 'Withdrawn by student';
  await request.save();

  res.json({ success: true, message: 'Request withdrawn', data: { request } });
});

module.exports = {
  createRequest,
  listRequests,
  getRequest,
  approveRequest,
  rejectRequest,
  cancelRequest,
};
