const mongoose = require('mongoose');
const crypto = require('crypto');
const {
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUS,
} = require('../config/constants');

/**
 * A single timeline entry. We store the status at that moment plus an optional
 * remark, so the frontend can render Pending -> In Progress -> Resolved and
 * show exactly who changed what and when.
 */
const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: Object.values(COMPLAINT_STATUS),
      required: true,
    },
    remark: { type: String, trim: true, maxlength: 500 },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const complaintSchema = new mongoose.Schema(
  {
    ticketId: {
      type: String,
      unique: true,
      index: true,
      default: () =>
        `CMP-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    // Filled from the student's active allotment at creation time. Kept
    // optional so an admin can still file a complaint for a common area.
    room: { type: mongoose.Schema.Types.ObjectId, ref: 'Room' },
    category: {
      type: String,
      enum: COMPLAINT_CATEGORIES,
      required: [true, 'Category is required'],
    },
    priority: {
      type: String,
      enum: COMPLAINT_PRIORITIES,
      default: 'medium',
    },
    title: {
      type: String,
      required: [true, 'A short title is required'],
      trim: true,
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    imageUrl: { type: String, trim: true },
    status: {
      type: String,
      enum: Object.values(COMPLAINT_STATUS),
      default: COMPLAINT_STATUS.PENDING,
    },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    wardenRemark: { type: String, trim: true, maxlength: 500 },
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },
    resolvedAt: Date,
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

complaintSchema.index({ student: 1, createdAt: -1 });
complaintSchema.index({ status: 1, priority: 1 });
complaintSchema.index({ category: 1, createdAt: -1 });
complaintSchema.index({ assignedTo: 1, status: 1 });
complaintSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Complaint', complaintSchema);
