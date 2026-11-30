const Complaint = require('../models/Complaint');
const Allotment = require('../models/Allotment');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const {
  ROLES,
  ALLOTMENT_STATUS,
  COMPLAINT_STATUS,
  COMPLAINT_TRANSITIONS,
  NOTIFICATION_TYPES,
} = require('../config/constants');
const {
  getPagination,
  getSort,
  paginationMeta,
  searchRegex,
} = require('../utils/query');
const {
  createNotification,
  notifyRole,
  safeNotify,
} = require('../services/notificationService');

const POPULATE = [
  { path: 'student', select: 'name email rollNumber department year' },
  { path: 'room', select: 'hostel block floor roomNumber type' },
  { path: 'assignedTo', select: 'name email role' },
  { path: 'statusHistory.changedBy', select: 'name role' },
];

const roomLabel = (room) =>
  room ? `${room.hostel}, ${room.block}-${room.roomNumber}` : 'the hostel';

/** POST /api/complaints (multipart/form-data, optional `image`) */
const createComplaint = asyncHandler(async (req, res) => {
  const active = await Allotment.findOne({
    student: req.user._id,
    status: ALLOTMENT_STATUS.ACTIVE,
  }).populate('room', 'hostel block floor roomNumber');

  const complaint = await Complaint.create({
    student: req.user._id,
    room: active && active.room ? active.room._id : undefined,
    category: req.body.category,
    priority: req.body.priority || 'medium',
    title: req.body.title,
    description: req.body.description,
    imageUrl: req.file ? `/uploads/${req.file.filename}` : undefined,
    statusHistory: [
      {
        status: COMPLAINT_STATUS.PENDING,
        remark: 'Complaint submitted',
        changedBy: req.user._id,
        changedAt: new Date(),
      },
    ],
  });

  await safeNotify(() =>
    notifyRole(ROLES.WARDEN, {
      type: NOTIFICATION_TYPES.COMPLAINT,
      title: `New ${complaint.priority} priority complaint`,
      message: `${req.user.name}: "${complaint.title}"${
        active && active.room ? ` in ${roomLabel(active.room)}` : ''
      }.`,
      link: '/warden/complaints',
      meta: { complaintId: complaint._id, ticketId: complaint.ticketId },
    })
  );

  const populated = await Complaint.findById(complaint._id).populate(POPULATE);

  res.status(201).json({
    success: true,
    message: `Complaint ${complaint.ticketId} submitted`,
    data: { complaint: populated },
  });
});

/** GET /api/complaints */
const listComplaints = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};

  if (req.user.role === ROLES.STUDENT) {
    filter.student = req.user._id;
  } else {
    if (req.query.assignedTo) filter.assignedTo = req.query.assignedTo;
    if (req.query.mine === true) filter.assignedTo = req.user._id;
    if (req.query.unassigned === true) filter.assignedTo = null;
  }

  if (req.query.category) filter.category = req.query.category;
  if (req.query.status) filter.status = req.query.status;
  if (req.query.priority) filter.priority = req.query.priority;

  if (req.query.from || req.query.to) {
    filter.createdAt = {};
    if (req.query.from) {
      const from = new Date(req.query.from);
      from.setHours(0, 0, 0, 0);
      filter.createdAt.$gte = from;
    }
    if (req.query.to) {
      const to = new Date(req.query.to);
      to.setHours(23, 59, 59, 999);
      filter.createdAt.$lte = to;
    }
  }

  if (req.query.search) {
    const rx = searchRegex(req.query.search);
    const students = await User.find({
      $or: [{ name: rx }, { email: rx }, { rollNumber: rx }],
    })
      .select('_id')
      .lean();

    filter.$or = [
      { title: rx },
      { ticketId: rx },
      { description: rx },
      { student: { $in: students.map((s) => s._id) } },
    ];
  }

  const sort = getSort(
    req.query.sort,
    ['createdAt', 'updatedAt', 'priority', 'status', 'ticketId'],
    '-createdAt'
  );

  const [complaints, total] = await Promise.all([
    Complaint.find(filter).populate(POPULATE).sort(sort).skip(skip).limit(limit),
    Complaint.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: complaints,
    pagination: paginationMeta(total, page, limit),
  });
});

/** GET /api/complaints/:id */
const getComplaint = asyncHandler(async (req, res) => {
  const complaint = await Complaint.findById(req.params.id).populate(POPULATE);
  if (!complaint) throw ApiError.notFound('Complaint not found');

  if (
    req.user.role === ROLES.STUDENT &&
    !complaint.student._id.equals(req.user._id)
  ) {
    throw ApiError.forbidden('You can only view your own complaints');
  }

  res.json({ success: true, data: { complaint } });
});

/** PATCH /api/complaints/:id/assign */
const assignComplaint = asyncHandler(async (req, res) => {
  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) throw ApiError.notFound('Complaint not found');

  const warden = await User.findOne({
    _id: req.body.wardenId,
    role: ROLES.WARDEN,
    isActive: true,
  });
  if (!warden) throw ApiError.notFound('Warden not found');

  complaint.assignedTo = warden._id;
  complaint.statusHistory.push({
    status: complaint.status,
    remark: `Assigned to ${warden.name}`,
    changedBy: req.user._id,
    changedAt: new Date(),
  });
  await complaint.save();

  await safeNotify(async () => {
    await createNotification({
      user: warden._id,
      type: NOTIFICATION_TYPES.COMPLAINT,
      title: `Complaint ${complaint.ticketId} assigned to you`,
      message: `"${complaint.title}" needs your attention.`,
      link: `/warden/complaints/${complaint._id}`,
      meta: { complaintId: complaint._id },
    });
    await createNotification({
      user: complaint.student,
      type: NOTIFICATION_TYPES.COMPLAINT,
      title: 'Complaint assigned',
      message: `${warden.name} is now handling ${complaint.ticketId}.`,
      link: `/student/complaints/${complaint._id}`,
      meta: { complaintId: complaint._id },
    });
  });

  const populated = await Complaint.findById(complaint._id).populate(POPULATE);

  res.json({
    success: true,
    message: `Assigned to ${warden.name}`,
    data: { complaint: populated },
  });
});

/**
 * PATCH /api/complaints/:id/status
 * Enforces the forward-only flow: Pending -> In Progress -> Resolved.
 */
const updateComplaintStatus = asyncHandler(async (req, res) => {
  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) throw ApiError.notFound('Complaint not found');

  const next = req.body.status;
  const current = complaint.status;

  if (current === next) {
    throw ApiError.conflict(`This complaint is already ${current.replace('_', ' ')}`);
  }

  if (!COMPLAINT_TRANSITIONS[current].includes(next)) {
    throw ApiError.badRequest(
      `A ${current.replace('_', ' ')} complaint cannot move to ${next.replace('_', ' ')}`
    );
  }

  // The validator cannot enforce this with `optional()`, so guard here too.
  if (next === COMPLAINT_STATUS.RESOLVED && !req.body.remark) {
    throw ApiError.unprocessable(
      'Add a closing remark before marking this complaint resolved',
      [{ field: 'remark', message: 'A closing remark is required to resolve a complaint' }]
    );
  }

  complaint.status = next;
  if (req.body.remark) complaint.wardenRemark = req.body.remark;
  if (!complaint.assignedTo) complaint.assignedTo = req.user._id;
  if (next === COMPLAINT_STATUS.RESOLVED) complaint.resolvedAt = new Date();

  complaint.statusHistory.push({
    status: next,
    remark:
      req.body.remark ||
      (next === COMPLAINT_STATUS.IN_PROGRESS
        ? 'Work has started on this complaint'
        : 'Complaint resolved'),
    changedBy: req.user._id,
    changedAt: new Date(),
  });

  await complaint.save();

  await safeNotify(() =>
    createNotification({
      user: complaint.student,
      type: NOTIFICATION_TYPES.COMPLAINT,
      title:
        next === COMPLAINT_STATUS.RESOLVED
          ? `Complaint ${complaint.ticketId} resolved`
          : `Complaint ${complaint.ticketId} is in progress`,
      message:
        req.body.remark ||
        (next === COMPLAINT_STATUS.RESOLVED
          ? 'Your complaint has been marked resolved.'
          : 'The hostel team has started working on your complaint.'),
      link: `/student/complaints/${complaint._id}`,
      meta: { complaintId: complaint._id, status: next },
    })
  );

  const populated = await Complaint.findById(complaint._id).populate(POPULATE);

  res.json({
    success: true,
    message: `Complaint marked ${next.replace('_', ' ')}`,
    data: { complaint: populated },
  });
});

/** PATCH /api/complaints/:id/remark - add a note without changing status. */
const addRemark = asyncHandler(async (req, res) => {
  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) throw ApiError.notFound('Complaint not found');

  complaint.wardenRemark = req.body.remark;
  if (!complaint.assignedTo) complaint.assignedTo = req.user._id;

  complaint.statusHistory.push({
    status: complaint.status,
    remark: req.body.remark,
    changedBy: req.user._id,
    changedAt: new Date(),
  });
  await complaint.save();

  await safeNotify(() =>
    createNotification({
      user: complaint.student,
      type: NOTIFICATION_TYPES.COMPLAINT,
      title: `Update on ${complaint.ticketId}`,
      message: req.body.remark,
      link: `/student/complaints/${complaint._id}`,
      meta: { complaintId: complaint._id },
    })
  );

  const populated = await Complaint.findById(complaint._id).populate(POPULATE);

  res.json({
    success: true,
    message: 'Remark added',
    data: { complaint: populated },
  });
});

module.exports = {
  createComplaint,
  listComplaints,
  getComplaint,
  assignComplaint,
  updateComplaintStatus,
  addRemark,
};
