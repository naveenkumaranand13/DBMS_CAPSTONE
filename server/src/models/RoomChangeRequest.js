const mongoose = require('mongoose');
const {
  ROOM_CHANGE_STATUS,
  ROOM_TYPES,
} = require('../config/constants');

/**
 * RoomChangeRequest
 * A student with an active allotment can ask to move. The warden either
 * approves (the system then finds a free bed in the requested/any room) or
 * rejects with a reason. The request keeps both the old and new room so the
 * history is readable without joining old allotments.
 */
const roomChangeRequestSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    allotment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Allotment',
      required: true,
    },
    fromRoom: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      required: true,
    },
    toRoom: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      default: null,
    },
    newAllotment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Allotment',
      default: null,
    },
    preferences: {
      hostel: { type: String, trim: true },
      block: { type: String, trim: true, uppercase: true },
      floor: { type: Number, min: 0 },
      type: { type: String, enum: Object.values(ROOM_TYPES) },
    },
    reason: {
      type: String,
      required: [true, 'Please explain why you need a room change'],
      trim: true,
      maxlength: [500, 'Reason cannot exceed 500 characters'],
    },
    status: {
      type: String,
      enum: Object.values(ROOM_CHANGE_STATUS),
      default: ROOM_CHANGE_STATUS.PENDING,
    },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: Date,
    reviewRemark: { type: String, trim: true, maxlength: 500 },
  },
  { timestamps: true }
);

roomChangeRequestSchema.index({ student: 1, status: 1 });
roomChangeRequestSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('RoomChangeRequest', roomChangeRequestSchema);
