const express = require('express');
const {
  listNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
} = require('../controllers/notificationController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { objectIdParam, paginationRules } = require('../validators/common');
const { listNotificationRules } = require('../validators/notificationValidators');

const router = express.Router();

router.use(protect);

router.get('/', paginationRules, listNotificationRules, validate, listNotifications);
router.get('/unread-count', getUnreadCount);
router.patch('/read-all', markAllAsRead);
router.patch('/:id/read', objectIdParam(), validate, markAsRead);
router.delete('/:id', objectIdParam(), validate, deleteNotification);

module.exports = router;
