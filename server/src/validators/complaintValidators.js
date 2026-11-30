const { body, query } = require('express-validator');
const {
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUS,
} = require('../config/constants');

const createComplaintRules = [
  body('category')
    .isIn(COMPLAINT_CATEGORIES)
    .withMessage('Choose a valid category'),
  body('priority')
    .optional({ values: 'falsy' })
    .isIn(COMPLAINT_PRIORITIES)
    .withMessage('Invalid priority'),
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Give the complaint a short title')
    .isLength({ max: 120 }),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Describe the problem')
    .isLength({ max: 2000 }),
];

const listComplaintRules = [
  query('category')
    .optional({ values: 'falsy' })
    .isIn(COMPLAINT_CATEGORIES)
    .withMessage('Invalid category'),
  query('status')
    .optional({ values: 'falsy' })
    .isIn(Object.values(COMPLAINT_STATUS))
    .withMessage('Invalid status'),
  query('priority')
    .optional({ values: 'falsy' })
    .isIn(COMPLAINT_PRIORITIES)
    .withMessage('Invalid priority'),
  query('assignedTo').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid warden id'),
  query('from').optional({ values: 'falsy' }).isISO8601().withMessage('Invalid start date'),
  query('to').optional({ values: 'falsy' }).isISO8601().withMessage('Invalid end date'),
  query('mine').optional().isBoolean().toBoolean(),
  query('unassigned').optional().isBoolean().toBoolean(),
];

const assignComplaintRules = [
  body('wardenId').isMongoId().withMessage('Choose a warden to assign'),
];

const updateComplaintStatusRules = [
  body('status')
    .isIn([COMPLAINT_STATUS.IN_PROGRESS, COMPLAINT_STATUS.RESOLVED])
    .withMessage('Status can only move to in progress or resolved'),
  body('remark')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 500 })
    .custom((value, { req }) => {
      if (req.body.status === COMPLAINT_STATUS.RESOLVED && !value) {
        throw new Error('Add a closing remark before marking this complaint resolved');
      }
      return true;
    }),
];

const addRemarkRules = [
  body('remark')
    .trim()
    .notEmpty()
    .withMessage('Remark cannot be empty')
    .isLength({ max: 500 }),
];

module.exports = {
  createComplaintRules,
  listComplaintRules,
  assignComplaintRules,
  updateComplaintStatusRules,
  addRemarkRules,
};
