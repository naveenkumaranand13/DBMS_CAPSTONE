const Room = require('../models/Room');
const Allotment = require('../models/Allotment');
const Complaint = require('../models/Complaint');
const RoomChangeRequest = require('../models/RoomChangeRequest');
const User = require('../models/User');
const Notification = require('../models/Notification');
const asyncHandler = require('../utils/asyncHandler');
const {
  ROLES,
  ROOM_STATUS,
  ALLOTMENT_STATUS,
  COMPLAINT_STATUS,
  ROOM_CHANGE_STATUS,
} = require('../config/constants');

/* ----------------------------- helpers ----------------------------- */

function monthBuckets(count = 6) {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() - (count - 1), 1);

  return Array.from({ length: count }, (_, index) => {
    const date = new Date(start.getFullYear(), start.getMonth() + index, 1);
    return {
      key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
      label: date.toLocaleString('en-US', { month: 'short' }),
      start: date,
      count: 0,
    };
  });
}

/** Monthly counts, padded with zeroes so charts always show six points. */
async function monthlyTrend(Model, filter = {}, dateField = 'createdAt', count = 6) {
  const buckets = monthBuckets(count);
  const start = buckets[0].start;

  const rows = await Model.aggregate([
    { $match: { ...filter, [dateField]: { $gte: start } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m', date: `$${dateField}` } },
        count: { $sum: 1 },
      },
    },
  ]);

  const byMonth = new Map(rows.map((row) => [row._id, row.count]));
  return buckets.map((bucket) => ({
    month: bucket.key,
    label: bucket.label,
    count: byMonth.get(bucket.key) || 0,
  }));
}

const startOfToday = () => {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date;
};

const startOfMonth = () => {
  const date = new Date();
  date.setDate(1);
  date.setHours(0, 0, 0, 0);
  return date;
};

/* --------------------------- dashboards --------------------------- */

/** GET /api/dashboard */
const getDashboard = asyncHandler(async (req, res) => {
  if (req.user.role === ROLES.STUDENT) {
    const studentId = req.user._id;

    const [
      activeAllotment,
      pendingAllotment,
      pendingRoomChange,
      totalComplaints,
      openComplaints,
      resolvedComplaints,
      recentComplaints,
      unreadNotifications,
      byCategory,
      trend,
    ] = await Promise.all([
      Allotment.findOne({
        student: studentId,
        status: ALLOTMENT_STATUS.ACTIVE,
      }).populate('room', 'hostel block floor roomNumber type capacity occupiedBeds'),
      Allotment.findOne({
        student: studentId,
        status: ALLOTMENT_STATUS.PENDING,
      }).populate('room', 'hostel block floor roomNumber type'),
      RoomChangeRequest.findOne({
        student: studentId,
        status: ROOM_CHANGE_STATUS.PENDING,
      }).populate('fromRoom', 'hostel block floor roomNumber'),
      Complaint.countDocuments({ student: studentId }),
      Complaint.countDocuments({
        student: studentId,
        status: { $ne: COMPLAINT_STATUS.RESOLVED },
      }),
      Complaint.countDocuments({
        student: studentId,
        status: COMPLAINT_STATUS.RESOLVED,
      }),
      Complaint.find({ student: studentId })
        .sort('-createdAt')
        .limit(5)
        .populate('room', 'hostel block floor roomNumber')
        .populate('assignedTo', 'name'),
      Notification.countDocuments({ user: studentId, isRead: false }),
      Complaint.aggregate([
        { $match: { student: studentId } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $project: { _id: 0, category: '$_id', count: 1 } },
      ]),
      monthlyTrend(Complaint, { student: studentId }),
    ]);

    return res.json({
      success: true,
      data: {
        role: req.user.role,
        allotment: { active: activeAllotment, pending: pendingAllotment },
        roomChange: pendingRoomChange,
        complaints: {
          total: totalComplaints,
          open: openComplaints,
          resolved: resolvedComplaints,
          byCategory,
          trend,
        },
        recentComplaints,
        unreadNotifications,
      },
    });
  }

  // ------------------------- warden / admin -------------------------
  const [roomStats] = await Room.aggregate([
    {
      $group: {
        _id: null,
        totalRooms: { $sum: 1 },
        totalBeds: { $sum: '$capacity' },
        occupiedBeds: { $sum: '$occupiedBeds' },
        maintenanceRooms: {
          $sum: { $cond: [{ $eq: ['$status', ROOM_STATUS.MAINTENANCE] }, 1, 0] },
        },
      },
    },
  ]);

  const occupancy = roomStats || {
    totalRooms: 0,
    totalBeds: 0,
    occupiedBeds: 0,
    maintenanceRooms: 0,
  };

  const [
    pendingAllotments,
    activeAllotments,
    pendingRoomChanges,
    openComplaints,
    resolvedComplaints,
    complaintsToday,
    resolvedThisMonth,
    totalStudents,
    totalWardens,
    assignedToMe,
    byCategory,
    byPriority,
    byStatus,
    complaintTrend,
    allotmentTrend,
    recentComplaints,
    recentAllotments,
    recentRoomChanges,
  ] = await Promise.all([
    Allotment.countDocuments({ status: ALLOTMENT_STATUS.PENDING }),
    Allotment.countDocuments({ status: ALLOTMENT_STATUS.ACTIVE }),
    RoomChangeRequest.countDocuments({ status: ROOM_CHANGE_STATUS.PENDING }),
    Complaint.countDocuments({
      status: { $in: [COMPLAINT_STATUS.PENDING, COMPLAINT_STATUS.IN_PROGRESS] },
    }),
    Complaint.countDocuments({ status: COMPLAINT_STATUS.RESOLVED }),
    Complaint.countDocuments({ createdAt: { $gte: startOfToday() } }),
    Complaint.countDocuments({
      status: COMPLAINT_STATUS.RESOLVED,
      resolvedAt: { $gte: startOfMonth() },
    }),
    User.countDocuments({ role: ROLES.STUDENT, isActive: true }),
    User.countDocuments({ role: ROLES.WARDEN, isActive: true }),
    Complaint.countDocuments({
      assignedTo: req.user._id,
      status: { $ne: COMPLAINT_STATUS.RESOLVED },
    }),
    Complaint.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $project: { _id: 0, category: '$_id', count: 1 } },
    ]),
    Complaint.aggregate([
      { $group: { _id: '$priority', count: { $sum: 1 } } },
      { $project: { _id: 0, priority: '$_id', count: 1 } },
    ]),
    Complaint.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $project: { _id: 0, status: '$_id', count: 1 } },
    ]),
    monthlyTrend(Complaint),
    monthlyTrend(Allotment),
    Complaint.find()
      .sort('-createdAt')
      .limit(5)
      .populate('student', 'name rollNumber')
      .populate('room', 'hostel block roomNumber')
      .populate('assignedTo', 'name'),
    Allotment.find()
      .sort('-createdAt')
      .limit(5)
      .populate('student', 'name rollNumber')
      .populate('room', 'hostel block roomNumber type'),
    RoomChangeRequest.find()
      .sort('-createdAt')
      .limit(5)
      .populate('student', 'name rollNumber')
      .populate('fromRoom', 'hostel block roomNumber')
      .populate('toRoom', 'hostel block roomNumber'),
  ]);

  const vacantBeds = Math.max(occupancy.totalBeds - occupancy.occupiedBeds, 0);

  res.json({
    success: true,
    data: {
      role: req.user.role,
      occupancy: {
        totalRooms: occupancy.totalRooms,
        totalBeds: occupancy.totalBeds,
        occupiedBeds: occupancy.occupiedBeds,
        vacantBeds,
        maintenanceRooms: occupancy.maintenanceRooms,
        occupancyRate: occupancy.totalBeds
          ? Math.round((occupancy.occupiedBeds / occupancy.totalBeds) * 100)
          : 0,
      },
      counts: {
        pendingAllotments,
        activeAllotments,
        pendingRoomChanges,
        openComplaints,
        resolvedComplaints,
        complaintsToday,
        resolvedThisMonth,
        totalStudents,
        totalWardens,
        assignedToMe,
      },
      complaints: {
        byCategory,
        byPriority,
        byStatus,
        trend: complaintTrend,
      },
      allotments: { trend: allotmentTrend },
      recent: {
        complaints: recentComplaints,
        allotments: recentAllotments,
        roomChanges: recentRoomChanges,
      },
    },
  });
});

module.exports = { getDashboard };
