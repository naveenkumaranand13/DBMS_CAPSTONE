const { body, query } = require('express-validator');
const { ROOM_TYPES, ROOM_STATUS } = require('../config/constants');

const baseRoomRules = (optional = false) => {
  const maybe = (chain) => (optional ? chain.optional() : chain);

  return [
    maybe(body('hostel').trim().notEmpty().withMessage('Hostel is required').isLength({ max: 80 })),
    maybe(body('block').trim().notEmpty().withMessage('Block is required').isLength({ max: 10 })),
    maybe(
      body('floor')
        .isInt({ min: 0, max: 20 })
        .withMessage('Floor must be between 0 and 20')
        .toInt()
    ),
    maybe(
      body('roomNumber')
        .trim()
        .notEmpty()
        .withMessage('Room number is required')
        .isLength({ max: 10 })
    ),
    maybe(
      body('type')
        .isIn(Object.values(ROOM_TYPES))
        .withMessage('Type must be single, double or triple')
    ),
    body('status')
      .optional()
      .isIn(Object.values(ROOM_STATUS))
      .withMessage('Invalid room status'),
    body('amenities').optional().isArray().withMessage('Amenities must be a list'),
    body('amenities.*').optional().trim().isLength({ max: 40 }),
    body('notes').optional({ values: 'falsy' }).trim().isLength({ max: 300 }),
  ];
};

const createRoomRules = baseRoomRules(false);
const updateRoomRules = baseRoomRules(true);

const listRoomRules = [
  query('hostel').optional({ values: 'falsy' }).trim().isLength({ max: 80 }),
  query('block').optional({ values: 'falsy' }).trim().isLength({ max: 10 }),
  query('floor').optional({ values: 'falsy' }).isInt({ min: 0, max: 20 }).toInt(),
  query('type')
    .optional({ values: 'falsy' })
    .isIn(Object.values(ROOM_TYPES))
    .withMessage('Invalid room type'),
  query('status')
    .optional({ values: 'falsy' })
    .isIn(Object.values(ROOM_STATUS))
    .withMessage('Invalid room status'),
  query('available').optional().isBoolean().toBoolean(),
];

module.exports = { createRoomRules, updateRoomRules, listRoomRules };
