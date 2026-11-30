const mongoose = require('mongoose');
const {
  ROOM_TYPES,
  ROOM_CAPACITY,
  ROOM_STATUS,
} = require('../config/constants');

/**
 * Room
 * Hostels, blocks and floors are stored as fields rather than separate
 * collections. That keeps the schema small and makes "all rooms on floor 2 of
 * block B" a simple indexed query. A compound unique index prevents duplicate
 * room numbers inside a block.
 *
 * `occupiedBeds` is a counter that is atomically incremented when an allotment
 * is approved. This is what prevents over-capacity, even under concurrent
 * approvals.
 */
const roomSchema = new mongoose.Schema(
  {
    hostel: {
      type: String,
      required: [true, 'Hostel is required'],
      trim: true,
      maxlength: 80,
    },
    block: {
      type: String,
      required: [true, 'Block is required'],
      trim: true,
      uppercase: true,
      maxlength: 10,
    },
    floor: {
      type: Number,
      required: [true, 'Floor is required'],
      min: [0, 'Floor cannot be negative'],
      max: [20, 'Floor is unrealistically high'],
    },
    roomNumber: {
      type: String,
      required: [true, 'Room number is required'],
      trim: true,
      uppercase: true,
      maxlength: 10,
    },
    type: {
      type: String,
      enum: Object.values(ROOM_TYPES),
      required: [true, 'Room type is required'],
    },
    capacity: {
      type: Number,
      enum: [1, 2, 3],
      default: 1,
    },
    occupiedBeds: {
      type: Number,
      default: 0,
      min: 0,
    },
    status: {
      type: String,
      enum: Object.values(ROOM_STATUS),
      default: ROOM_STATUS.AVAILABLE,
    },
    amenities: {
      type: [String],
      default: [],
    },
    notes: { type: String, trim: true, maxlength: 300 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

roomSchema.index({ hostel: 1, block: 1, roomNumber: 1 }, { unique: true });
roomSchema.index({ hostel: 1, status: 1 });
roomSchema.index({ type: 1, status: 1 });

roomSchema.virtual('vacantBeds').get(function vacantBeds() {
  return Math.max(this.capacity - this.occupiedBeds, 0);
});

roomSchema.virtual('isOccupied').get(function isOccupied() {
  return this.occupiedBeds > 0;
});

// Keep capacity and availability status consistent before any normal save.
roomSchema.pre('validate', function syncDerivedFields(next) {
  if (this.type && ROOM_CAPACITY[this.type]) {
    this.capacity = ROOM_CAPACITY[this.type];
  }

  if (this.occupiedBeds > this.capacity) {
    this.invalidate(
      'occupiedBeds',
      `Room already has ${this.occupiedBeds} occupants but capacity is ${this.capacity}`
    );
  }

  if (this.status !== ROOM_STATUS.MAINTENANCE) {
    this.status =
      this.occupiedBeds >= this.capacity ? ROOM_STATUS.FULL : ROOM_STATUS.AVAILABLE;
  }

  next();
});

module.exports = mongoose.model('Room', roomSchema);
