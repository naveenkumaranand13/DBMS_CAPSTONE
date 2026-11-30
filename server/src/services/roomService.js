const Room = require('../models/Room');
const Allotment = require('../models/Allotment');
const ApiError = require('../utils/ApiError');
const {
  ROOM_STATUS,
  ALLOTMENT_STATUS,
} = require('../config/constants');

/**
 * Room occupancy service
 * ------------------------------------------------------------------
 * `occupiedBeds` on the Room document is the single source of truth for
 * capacity checks. Incrementing it with a conditional atomic update means two
 * wardens approving at the same time can never push a room over capacity.
 */

/** Recompute available/full without touching maintenance rooms. */
async function syncRoomStatus(roomId) {
  const room = await Room.findById(roomId);
  if (!room || room.status === ROOM_STATUS.MAINTENANCE) return room;

  const nextStatus =
    room.occupiedBeds >= room.capacity ? ROOM_STATUS.FULL : ROOM_STATUS.AVAILABLE;

  if (room.status !== nextStatus) {
    room.status = nextStatus;
    await room.save();
  }
  return room;
}

/** Give one bed back to the room's vacancy count. */
async function releaseBed(roomId) {
  if (!roomId) return null;
  const room = await Room.findOneAndUpdate(
    { _id: roomId, occupiedBeds: { $gt: 0 } },
    { $inc: { occupiedBeds: -1 } },
    { new: true }
  );
  if (room) await syncRoomStatus(room._id);
  return room;
}

/**
 * Find and reserve one bed.
 *
 * 1. Build a candidate list: either the room chosen by the warden, or rooms
 *    matching the student's preferences.
 * 2. Atomically increment occupiedBeds only if the room still has space.
 * 3. Pick the lowest free bed number (or the warden's requested bed).
 *
 * If the preferred filters have no vacancy, we fall back to any available room
 * so a warden can still house the student. The UI shows the assigned room.
 */
async function reserveBed({
  preferences = {},
  roomId = null,
  bedNumber = null,
  excludeRoomId = null,
} = {}) {
  let candidates = [];

  if (roomId) {
    const room = await Room.findById(roomId).lean();
    if (!room) throw ApiError.notFound('Room not found');
    candidates = [room];
  } else {
    const baseFilter = {
      status: { $ne: ROOM_STATUS.MAINTENANCE },
      $expr: { $lt: ['$occupiedBeds', '$capacity'] },
    };
    if (excludeRoomId) baseFilter._id = { $ne: excludeRoomId };

    const preferredFilter = { ...baseFilter };
    if (preferences.hostel) preferredFilter.hostel = preferences.hostel;
    if (preferences.block) preferredFilter.block = String(preferences.block).toUpperCase();
    if (preferences.floor !== undefined && preferences.floor !== null && preferences.floor !== '') {
      preferredFilter.floor = Number(preferences.floor);
    }
    if (preferences.type) preferredFilter.type = preferences.type;

    const sort = { hostel: 1, block: 1, floor: 1, roomNumber: 1 };

    candidates = await Room.find(preferredFilter).sort(sort).limit(30).lean();

    if (candidates.length === 0) {
      candidates = await Room.find(baseFilter).sort(sort).limit(30).lean();
    }
  }

  for (const candidate of candidates) {
    // Atomic capacity guard - this is the over-capacity prevention.
    const room = await Room.findOneAndUpdate(
      {
        _id: candidate._id,
        status: { $ne: ROOM_STATUS.MAINTENANCE },
        $expr: { $lt: ['$occupiedBeds', '$capacity'] },
      },
      { $inc: { occupiedBeds: 1 } },
      { new: true }
    );

    if (!room) continue; // someone else filled it first

    try {
      const usedBeds = await Allotment.find({
        room: room._id,
        status: ALLOTMENT_STATUS.ACTIVE,
      }).distinct('bedNumber');

      const used = new Set(usedBeds);
      let assignedBed =
        bedNumber && bedNumber <= room.capacity && !used.has(Number(bedNumber))
          ? Number(bedNumber)
          : null;

      if (!assignedBed) {
        for (let bed = 1; bed <= room.capacity; bed += 1) {
          if (!used.has(bed)) {
            assignedBed = bed;
            break;
          }
        }
      }

      if (!assignedBed) {
        await releaseBed(room._id);
        continue;
      }

      await syncRoomStatus(room._id);
      const freshRoom = await Room.findById(room._id);
      return { room: freshRoom, bedNumber: assignedBed };
    } catch (error) {
      await releaseBed(room._id);
      throw error;
    }
  }

  throw ApiError.conflict(
    'No vacant bed matches this request. Try a different block, floor or room type.'
  );
}

/**
 * Turn a pending allotment into an active one.
 * Retries on the rare duplicate-bed race (protected by a unique index).
 */
async function activateAllotment(
  allotment,
  {
    roomId,
    bedNumber,
    reviewedBy,
    remark,
    skipExistingCheck = false,
    excludeRoomId = null,
  } = {}
) {
  if (!skipExistingCheck) {
    const existing = await Allotment.findOne({
      student: allotment.student,
      status: ALLOTMENT_STATUS.ACTIVE,
      _id: { $ne: allotment._id },
    });
    if (existing) {
      throw ApiError.conflict('This student already has an active room allotment');
    }
  }

  let lastError;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const reserved = await reserveBed({
      preferences: allotment.preferences || {},
      roomId,
      bedNumber,
      excludeRoomId,
    });

    try {
      allotment.room = reserved.room._id;
      allotment.bedNumber = reserved.bedNumber;
      allotment.status = ALLOTMENT_STATUS.ACTIVE;
      allotment.reviewedBy = reviewedBy;
      allotment.reviewedAt = new Date();
      if (remark !== undefined && remark !== null) allotment.remark = remark;

      await allotment.save();
      return allotment;
    } catch (error) {
      await releaseBed(reserved.room._id);
      lastError = error;

      // Another approval took the same bed between our read and write.
      if (error.code === 11000 && attempt < 2) continue;
      throw error;
    }
  }

  throw lastError || ApiError.conflict('Could not assign a bed. Please try again.');
}

/** Bed-by-bed view used by the warden allotment screen. */
async function getBedMap(roomId, { includeStudent = true } = {}) {
  const room = await Room.findById(roomId);
  if (!room) throw ApiError.notFound('Room not found');

  const active = await Allotment.find({
    room: room._id,
    status: ALLOTMENT_STATUS.ACTIVE,
  })
    .populate('student', 'name rollNumber email department year')
    .lean();

  const byBed = new Map(active.map((a) => [a.bedNumber, a]));

  return {
    room,
    beds: Array.from({ length: room.capacity }, (_, index) => {
      const allotment = byBed.get(index + 1) || null;
      return {
        bedNumber: index + 1,
        occupied: Boolean(allotment),
        occupant: allotment
          ? includeStudent
            ? allotment.student
            : { occupied: true }
          : null,
        // Students should not receive internal allotment ids.
        allotmentId: allotment && includeStudent ? allotment._id : null,
      };
    }),
  };
}

module.exports = {
  reserveBed,
  releaseBed,
  syncRoomStatus,
  activateAllotment,
  getBedMap,
};
