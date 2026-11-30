const { body, query } = require('express-validator');
const { ALLOTMENT_STATUS, ROOM_TYPES } = require('../config/constants');

const applyRules = [
  body('preferences').optional().isObject().withMessage('Preferences must be an object'),
  body('preferences.hostel').optional({ values: 'falsy' }).trim().isLength({ max: 80 }),
  body('preferences.block').optional({ values: 'falsy' }).trim().isLength({ max: 10 }),
  body('preferences.floor')
    .optional({ values: 'falsy' })
    .isInt({ min: 0, max: 20 })
    .withMessage('Floor must be between 0 and 20')
    .toInt(),
  body('preferences.type')
    .optional({ values: 'falsy' })
    .isIn(Object.values(ROOM_TYPES))
    .withMessage('Invalid room type'),
  body('note').optional({ values: 'falsy' }).trim().isLength({ max: 500 }),
];

const approveRules = [
  body('roomId').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid room id'),
  body('bedNumber')
    .optional({ values: 'falsy' })
    .isInt({ min: 1, max: 3 })
    .withMessage('Bed number must be between 1 and 3')
    .toInt(),
  body('remark').optional({ values: 'falsy' }).trim().isLength({ max: 500 }),
];

const rejectRules = [
  body('reason')
    .trim()
    .notEmpty()
    .withMessage('Please give the student a reason')
    .isLength({ max: 500 }),
];

const listAllotmentRules = [
  query('status')
    .optional({ values: 'falsy' })
    .isIn(Object.values(ALLOTMENT_STATUS))
    .withMessage('Invalid allotment status'),
  query('studentId').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid student id'),
  query('hostel').optional({ values: 'falsy' }).trim().isLength({ max: 80 }),
  query('academicYear').optional({ values: 'falsy' }).trim().isLength({ max: 12 }),
];

const vacateRules = [
  body('remark').optional({ values: 'falsy' }).trim().isLength({ max: 500 }),
];

module.exports = { applyRules, approveRules, rejectRules, listAllotmentRules, vacateRules };
