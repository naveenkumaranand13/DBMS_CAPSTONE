const { body, query } = require('express-validator');
const { ROOM_CHANGE_STATUS, ROOM_TYPES } = require('../config/constants');

const createRoomChangeRules = [
  body('reason')
    .trim()
    .notEmpty()
    .withMessage('Please explain why you need a room change')
    .isLength({ max: 500 }),
  body('preferences').optional().isObject().withMessage('Preferences must be an object'),
  body('preferences.hostel').optional({ values: 'falsy' }).trim().isLength({ max: 80 }),
  body('preferences.block').optional({ values: 'falsy' }).trim().isLength({ max: 10 }),
  body('preferences.floor')
    .optional({ values: 'falsy' })
    .isInt({ min: 0, max: 20 })
    .toInt(),
  body('preferences.type')
    .optional({ values: 'falsy' })
    .isIn(Object.values(ROOM_TYPES))
    .withMessage('Invalid room type'),
];

const approveRoomChangeRules = [
  body('roomId').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid room id'),
  body('bedNumber')
    .optional({ values: 'falsy' })
    .isInt({ min: 1, max: 3 })
    .toInt(),
  body('remark').optional({ values: 'falsy' }).trim().isLength({ max: 500 }),
];

const rejectRoomChangeRules = [
  body('reviewRemark')
    .trim()
    .notEmpty()
    .withMessage('Please explain the rejection')
    .isLength({ max: 500 }),
];

const listRoomChangeRules = [
  query('status')
    .optional({ values: 'falsy' })
    .isIn(Object.values(ROOM_CHANGE_STATUS))
    .withMessage('Invalid request status'),
];

module.exports = {
  createRoomChangeRules,
  approveRoomChangeRules,
  rejectRoomChangeRules,
  listRoomChangeRules,
};
