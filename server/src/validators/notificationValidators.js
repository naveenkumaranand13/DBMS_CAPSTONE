const { query } = require('express-validator');
const { NOTIFICATION_TYPES } = require('../config/constants');

const listNotificationRules = [
  query('isRead').optional().isBoolean().toBoolean(),
  query('type')
    .optional({ values: 'falsy' })
    .isIn(Object.values(NOTIFICATION_TYPES))
    .withMessage('Invalid notification type'),
];

module.exports = { listNotificationRules };
