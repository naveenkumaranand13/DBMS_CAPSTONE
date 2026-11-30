const mongoose = require('mongoose');
const {
  ALLOTMENT_STATUS,
  ROOM_TYPES,
} = require('../config/constants');
const { currentAcademicYear } = require('../utils/query');

/**
 * Allotment
 * One row per application. When a warden approves it, the same row becomes
 * `active` and receives a room + bed number. Rejections and cancellations stay
 * in the collection so students and wardens have a full audit trail.
 *
 * A partial unique index guarantees that a bed cannot be given to two active
 * allotments at the same time.
 */
const allotmentSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    room: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      default: null,
    },
    bedNumber: {
      type: Number,
      min: 1,
      default: null,
    },
    status: {
      type: String,
      enum: Object.values(ALLOTMENT_STATUS),
      default: ALLOTMENT_STATUS.PENDING,
    },
    preferences: {
      hostel: { type: String, trim: true },
      block: { type: String, trim: true, uppercase: true },
      floor: { type: Number, min: 0 },
      type: { type: String, enum: Object.values(ROOM_TYPES) },
    },
    note: { type: String, trim: true, maxlength: 500 },
    academicYear: {
      type: String,
      default: () => currentAcademicYear(),
    },
    appliedAt: { type: Date, default: Date.now },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: Date,
    remark: { type: String, trim: true, maxlength: 500 },
    vacatedAt: Date,
  },
  { timestamps: true }
);

allotmentSchema.index({ student: 1, status: 1 });
allotmentSchema.index({ room: 1, status: 1 });
allotmentSchema.index({ status: 1, createdAt: -1 });
allotmentSchema.index(
  { room: 1, bedNumber: 1 },
  {
    unique: true,
    partialFilterExpression: { status: ALLOTMENT_STATUS.ACTIVE },
    name: 'one_active_allotment_per_bed',
  }
);

module.exports = mongoose.model('Allotment', allotmentSchema);
