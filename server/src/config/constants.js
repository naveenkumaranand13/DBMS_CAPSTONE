/**
 * Shared domain constants.
 * Keeping enums in one place means the models, validators and controllers
 * can never drift apart (a classic source of viva questions).
 */

const ROLES = Object.freeze({
  STUDENT: 'student',
  WARDEN: 'warden',
  ADMIN: 'admin',
});

const ROOM_TYPES = Object.freeze({
  SINGLE: 'single',
  DOUBLE: 'double',
  TRIPLE: 'triple',
});

// A room's bed count is derived from its type. This keeps the two fields
// consistent and gives us a single source of truth for over-capacity checks.
const ROOM_CAPACITY = Object.freeze({
  single: 1,
  double: 2,
  triple: 3,
});

const ROOM_STATUS = Object.freeze({
  AVAILABLE: 'available',
  FULL: 'full',
  MAINTENANCE: 'maintenance',
});

const ALLOTMENT_STATUS = Object.freeze({
  PENDING: 'pending',
  ACTIVE: 'active',
  REJECTED: 'rejected',
  CANCELLED: 'cancelled',
  VACATED: 'vacated',
  TRANSFERRED: 'transferred',
});

const ROOM_CHANGE_STATUS = Object.freeze({
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  CANCELLED: 'cancelled',
});

const COMPLAINT_CATEGORIES = Object.freeze([
  'electrical',
  'plumbing',
  'internet',
  'cleaning',
  'furniture',
  'other',
]);

const COMPLAINT_PRIORITIES = Object.freeze(['low', 'medium', 'high', 'urgent']);

const COMPLAINT_STATUS = Object.freeze({
  PENDING: 'pending',
  IN_PROGRESS: 'in_progress',
  RESOLVED: 'resolved',
});

// Allowed forward transitions for a complaint. Resolved is final.
const COMPLAINT_TRANSITIONS = Object.freeze({
  pending: ['in_progress', 'resolved'],
  in_progress: ['resolved'],
  resolved: [],
});

const NOTIFICATION_TYPES = Object.freeze({
  ALLOTMENT: 'allotment',
  ROOM_CHANGE: 'room_change',
  COMPLAINT: 'complaint',
  SYSTEM: 'system',
});

const HOSTELS = Object.freeze(['Aravali Hostel', 'Nilgiri Hostel']);

module.exports = {
  ROLES,
  ROOM_TYPES,
  ROOM_CAPACITY,
  ROOM_STATUS,
  ALLOTMENT_STATUS,
  ROOM_CHANGE_STATUS,
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUS,
  COMPLAINT_TRANSITIONS,
  NOTIFICATION_TYPES,
  HOSTELS,
};
