const Room = require('../models/Room');
const Complaint = require('../models/Complaint');
const Allotment = require('../models/Allotment');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Report controllers are admin-only. Each returns a small, chart-friendly
 * array plus a totals object so the frontend never has to re-aggregate data.
 */

/** GET /api/reports/occupancy?groupBy=hostel|block|floor */
const getOccupancyReport = asyncHandler(async (req, res) => {
  const groupBy = ['hostel', 'block', 'floor'].includes(req.query.groupBy)
    ? req.query.groupBy
    : 'hostel';

  const groupId =
    groupBy === 'floor'
      ? { hostel: '$hostel', block: '$block', floor: '$floor' }
      : groupBy === 'block'
        ? { hostel: '$hostel', block: '$block' }
        : { hostel: '$hostel' };

  const rows = await Room.aggregate([
    {
      $group: {
        _id: groupId,
        rooms: { $sum: 1 },
        beds: { $sum: '$capacity' },
        occupied: { $sum: '$occupiedBeds' },
        maintenance: {
          $sum: { $cond: [{ $eq: ['$status', 'maintenance'] }, 1, 0] },
        },
      },
    },
    {
      $addFields: {
        vacant: { $subtract: ['$beds', '$occupied'] },
        occupancyRate: {
          $cond: [
            { $gt: ['$beds', 0] },
            { $round: [{ $multiply: [{ $divide: ['$occupied', '$beds'] }, 100] }, 0] },
            0,
          ],
        },
      },
    },
    { $sort: { '_id.hostel': 1, '_id.block': 1, '_id.floor': 1 } },
  ]);

  const data = rows.map((row) => {
    const label = [
      row._id.hostel,
      row._id.block ? `Block ${row._id.block}` : null,
      row._id.floor !== undefined && row._id.floor !== null
        ? `Floor ${row._id.floor}`
        : null,
    ]
      .filter(Boolean)
      .join(' · ');

    return {
      label,
      hostel: row._id.hostel,
      block: row._id.block || null,
      floor: row._id.floor ?? null,
      rooms: row.rooms,
      beds: row.beds,
      occupied: row.occupied,
      vacant: row.vacant,
      maintenance: row.maintenance,
      occupancyRate: row.occupancyRate,
    };
  });

  res.json({
    success: true,
    data: {
      groupBy,
      rows: data,
      totals: {
        rooms: data.reduce((sum, row) => sum + row.rooms, 0),
        beds: data.reduce((sum, row) => sum + row.beds, 0),
        occupied: data.reduce((sum, row) => sum + row.occupied, 0),
        vacant: data.reduce((sum, row) => sum + row.vacant, 0),
        maintenance: data.reduce((sum, row) => sum + row.maintenance, 0),
      },
    },
  });
});

/** GET /api/reports/complaints?groupBy=category|status|priority|month&from=&to= */
const getComplaintReport = asyncHandler(async (req, res) => {
  const groupBy = ['category', 'status', 'priority', 'month'].includes(req.query.groupBy)
    ? req.query.groupBy
    : 'category';

  const match = {};
  if (req.query.from || req.query.to) {
    match.createdAt = {};
    if (req.query.from) {
      const from = new Date(req.query.from);
      from.setHours(0, 0, 0, 0);
      match.createdAt.$gte = from;
    }
    if (req.query.to) {
      const to = new Date(req.query.to);
      to.setHours(23, 59, 59, 999);
      match.createdAt.$lte = to;
    }
  }

  const groupId =
    groupBy === 'month'
      ? { $dateToString: { format: '%Y-%m', date: '$createdAt' } }
      : `$${groupBy}`;

  const [rows, byStatus, total] = await Promise.all([
    Complaint.aggregate([
      { $match: match },
      { $group: { _id: groupId, count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Complaint.aggregate([
      { $match: match },
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $project: { _id: 0, status: '$_id', count: 1 } },
    ]),
    Complaint.countDocuments(match),
  ]);

  res.json({
    success: true,
    data: {
      groupBy,
      rows: rows.map((row) => ({ key: row._id, count: row.count })),
      byStatus,
      total,
    },
  });
});

/** GET /api/reports/allotments?groupBy=status|hostel|month */
const getAllotmentReport = asyncHandler(async (req, res) => {
  const groupBy = ['status', 'hostel', 'month'].includes(req.query.groupBy)
    ? req.query.groupBy
    : 'status';

  const pipeline = [];

  if (groupBy === 'hostel') {
    pipeline.push(
      {
        $lookup: {
          from: 'rooms',
          localField: 'room',
          foreignField: '_id',
          as: 'roomDoc',
        },
      },
      { $unwind: { path: '$roomDoc', preserveNullAndEmptyArrays: true } }
    );
  }

  const groupId =
    groupBy === 'month'
      ? { $dateToString: { format: '%Y-%m', date: '$createdAt' } }
      : groupBy === 'hostel'
        ? '$roomDoc.hostel'
        : '$status';

  pipeline.push(
    { $group: { _id: groupId, count: { $sum: 1 } } },
    { $sort: { count: -1 } }
  );

  const [rows, byStatus, total] = await Promise.all([
    Allotment.aggregate(pipeline),
    Allotment.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $project: { _id: 0, status: '$_id', count: 1 } },
    ]),
    Allotment.countDocuments(),
  ]);

  res.json({
    success: true,
    data: {
      groupBy,
      rows: rows.map((row) => ({ key: row._id || 'Unassigned', count: row.count })),
      byStatus,
      total,
    },
  });
});

module.exports = {
  getOccupancyReport,
  getComplaintReport,
  getAllotmentReport,
};
