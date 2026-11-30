const Room = require('../models/Room');
const Allotment = require('../models/Allotment');
const Complaint = require('../models/Complaint');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const {
  ROOM_CAPACITY,
  ROOM_STATUS,
  ALLOTMENT_STATUS,
  ROLES,
} = require('../config/constants');
const { getPagination, getSort, paginationMeta, searchRegex } = require('../utils/query');
const { getBedMap } = require('../services/roomService');

/** GET /api/rooms */
const listRooms = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};

  if (req.query.hostel) filter.hostel = req.query.hostel;
  if (req.query.block) filter.block = String(req.query.block).toUpperCase();
  if (req.query.floor !== undefined) filter.floor = req.query.floor;
  if (req.query.type) filter.type = req.query.type;

  if (req.query.available === true) {
    filter.status = { $ne: ROOM_STATUS.MAINTENANCE };
    filter.$expr = { $lt: ['$occupiedBeds', '$capacity'] };
  } else if (req.query.status) {
    filter.status = req.query.status;
  }

  if (req.query.search) {
    const rx = searchRegex(req.query.search);
    filter.$or = [{ roomNumber: rx }, { hostel: rx }, { block: rx }];
  }

  const sort = getSort(
    req.query.sort,
    ['hostel', 'block', 'floor', 'roomNumber', 'type', 'capacity', 'occupiedBeds', 'status', 'createdAt'],
    'hostel,block,floor,roomNumber'
  );

  const [rooms, total] = await Promise.all([
    Room.find(filter).sort(sort).skip(skip).limit(limit),
    Room.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: rooms,
    pagination: paginationMeta(total, page, limit),
  });
});

/** GET /api/rooms/meta - hierarchy + headline numbers for filter panels. */
const getRoomMeta = asyncHandler(async (req, res) => {
  const rooms = await Room.find()
    .select('hostel block floor type capacity occupiedBeds status')
    .lean();

  const hostelMap = new Map();

  rooms.forEach((room) => {
    if (!hostelMap.has(room.hostel)) {
      hostelMap.set(room.hostel, { name: room.hostel, roomCount: 0, blocks: new Map() });
    }
    const hostel = hostelMap.get(room.hostel);
    hostel.roomCount += 1;

    if (!hostel.blocks.has(room.block)) {
      hostel.blocks.set(room.block, { name: room.block, roomCount: 0, floors: new Set() });
    }
    const block = hostel.blocks.get(room.block);
    block.roomCount += 1;
    block.floors.add(room.floor);
  });

  const hostels = Array.from(hostelMap.values())
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((hostel) => ({
      name: hostel.name,
      roomCount: hostel.roomCount,
      blocks: Array.from(hostel.blocks.values())
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((block) => ({
          name: block.name,
          roomCount: block.roomCount,
          floors: Array.from(block.floors).sort((a, b) => a - b),
        })),
    }));

  const totalBeds = rooms.reduce((sum, room) => sum + room.capacity, 0);
  const occupiedBeds = rooms.reduce((sum, room) => sum + room.occupiedBeds, 0);

  const types = Object.keys(ROOM_CAPACITY).map((type) => {
    const matching = rooms.filter((room) => room.type === type);
    return {
      type,
      rooms: matching.length,
      beds: matching.reduce((sum, room) => sum + room.capacity, 0),
      occupied: matching.reduce((sum, room) => sum + room.occupiedBeds, 0),
    };
  });

  res.json({
    success: true,
    data: {
      hostels,
      types,
      summary: {
        totalRooms: rooms.length,
        totalBeds,
        occupiedBeds,
        vacantBeds: Math.max(totalBeds - occupiedBeds, 0),
        maintenanceRooms: rooms.filter((room) => room.status === ROOM_STATUS.MAINTENANCE)
          .length,
        occupancyRate: totalBeds ? Math.round((occupiedBeds / totalBeds) * 100) : 0,
      },
    },
  });
});

/** GET /api/rooms/:id - room + bed map (student names hidden from students). */
const getRoom = asyncHandler(async (req, res) => {
  const includeStudent = req.user.role !== ROLES.STUDENT;
  const bedMap = await getBedMap(req.params.id, { includeStudent });
  res.json({ success: true, data: bedMap });
});

/** GET /api/rooms/:id/beds */
const getRoomBeds = asyncHandler(async (req, res) => {
  const includeStudent = req.user.role !== ROLES.STUDENT;
  const bedMap = await getBedMap(req.params.id, { includeStudent });
  res.json({ success: true, data: bedMap });
});

/** POST /api/rooms - admin only. */
const createRoom = asyncHandler(async (req, res) => {
  const { hostel, block, floor, roomNumber, type, status, amenities, notes } = req.body;

  const room = await Room.create({
    hostel,
    block,
    floor,
    roomNumber,
    type,
    status,
    amenities: amenities || [],
    notes,
    createdBy: req.user._id,
  });

  res.status(201).json({
    success: true,
    message: `Room ${room.block}-${room.roomNumber} added`,
    data: { room },
  });
});

/** PATCH /api/rooms/:id - admin only. */
const updateRoom = asyncHandler(async (req, res) => {
  const room = await Room.findById(req.params.id);
  if (!room) throw ApiError.notFound('Room not found');

  // Changing a double room to a single is only allowed once it is empty.
  if (req.body.type && ROOM_CAPACITY[req.body.type] < room.occupiedBeds) {
    throw ApiError.conflict(
      `This room has ${room.occupiedBeds} occupants. Vacate them before changing the room type.`
    );
  }

  if (req.body.status === ROOM_STATUS.MAINTENANCE && room.occupiedBeds > 0) {
    throw ApiError.conflict('Move the current occupants out before marking this room for maintenance');
  }

  ['hostel', 'block', 'floor', 'roomNumber', 'type', 'amenities', 'notes'].forEach(
    (field) => {
      if (req.body[field] !== undefined) room[field] = req.body[field];
    }
  );

  if (req.body.status) room.status = req.body.status;

  await room.save();

  res.json({
    success: true,
    message: `Room ${room.block}-${room.roomNumber} updated`,
    data: { room },
  });
});

/**
 * DELETE /api/rooms/:id
 * Occupied rooms are protected. Complaints keep their text but lose the room
 * reference so the history page never breaks.
 */
const deleteRoom = asyncHandler(async (req, res) => {
  const room = await Room.findById(req.params.id);
  if (!room) throw ApiError.notFound('Room not found');

  if (room.occupiedBeds > 0) {
    throw ApiError.conflict('This room still has occupants and cannot be deleted');
  }

  const linkedAllotments = await Allotment.countDocuments({
    room: room._id,
    status: { $in: [ALLOTMENT_STATUS.ACTIVE, ALLOTMENT_STATUS.PENDING] },
  });
  if (linkedAllotments > 0) {
    throw ApiError.conflict('This room is linked to an active allotment');
  }

  await Complaint.updateMany({ room: room._id }, { $set: { room: null } });
  await room.deleteOne();

  res.json({
    success: true,
    message: `Room ${room.block}-${room.roomNumber} deleted`,
  });
});

module.exports = {
  listRooms,
  getRoomMeta,
  getRoom,
  getRoomBeds,
  createRoom,
  updateRoom,
  deleteRoom,
};
