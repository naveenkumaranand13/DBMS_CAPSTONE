const Notification = require('../models/Notification');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { getPagination, paginationMeta } = require('../utils/query');

/** GET /api/notifications */
const listNotifications = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { user: req.user._id };

  if (req.query.isRead !== undefined) filter.isRead = req.query.isRead;
  if (req.query.type) filter.type = req.query.type;

  const [notifications, total, unread] = await Promise.all([
    Notification.find(filter).sort('-createdAt').skip(skip).limit(limit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ user: req.user._id, isRead: false }),
  ]);

  res.json({
    success: true,
    data: notifications,
    unreadCount: unread,
    pagination: paginationMeta(total, page, limit),
  });
});

/** GET /api/notifications/unread-count */
const getUnreadCount = asyncHandler(async (req, res) => {
  const count = await Notification.countDocuments({
    user: req.user._id,
    isRead: false,
  });
  res.json({ success: true, data: { unreadCount: count } });
});

/** PATCH /api/notifications/:id/read */
const markAsRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOne({
    _id: req.params.id,
    user: req.user._id,
  });
  if (!notification) throw ApiError.notFound('Notification not found');

  if (!notification.isRead) {
    notification.isRead = true;
    await notification.save();
  }

  res.json({ success: true, data: { notification } });
});

/** PATCH /api/notifications/read-all */
const markAllAsRead = asyncHandler(async (req, res) => {
  const result = await Notification.updateMany(
    { user: req.user._id, isRead: false },
    { $set: { isRead: true } }
  );

  res.json({
    success: true,
    message:
      result.modifiedCount === 0
        ? 'You are all caught up'
        : `${result.modifiedCount} notification${result.modifiedCount === 1 ? '' : 's'} marked as read`,
    data: { modifiedCount: result.modifiedCount },
  });
});

/** DELETE /api/notifications/:id */
const deleteNotification = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });
  if (!notification) throw ApiError.notFound('Notification not found');

  res.json({ success: true, message: 'Notification removed' });
});

module.exports = {
  listNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
};
