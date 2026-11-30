const { body } = require('express-validator');
const { ROLES } = require('../config/constants');

const createUserRules = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 80 }),
  body('email').trim().isEmail().withMessage('Enter a valid email address').normalizeEmail(),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters')
    .matches(/[A-Za-z]/)
    .withMessage('Password must contain a letter')
    .matches(/\d/)
    .withMessage('Password must contain a number'),
  body('role')
    .optional()
    .isIn(Object.values(ROLES))
    .withMessage('Role must be student, warden or admin'),
  body('phone').optional({ values: 'falsy' }).trim().isLength({ max: 20 }),
  body('rollNumber').optional({ values: 'falsy' }).trim().isLength({ max: 20 }),
  body('department').optional({ values: 'falsy' }).trim().isLength({ max: 80 }),
  body('year').optional({ values: 'falsy' }).isInt({ min: 1, max: 5 }).toInt(),
  body('hostel').optional({ values: 'falsy' }).trim().isLength({ max: 80 }),
  body('isActive').optional().isBoolean().toBoolean(),
];

const updateUserRules = [
  body('name').optional().trim().notEmpty().withMessage('Name cannot be empty').isLength({ max: 80 }),
  body('email').optional().trim().isEmail().withMessage('Enter a valid email address').normalizeEmail(),
  body('password')
    .optional({ values: 'falsy' })
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters')
    .matches(/[A-Za-z]/)
    .withMessage('Password must contain a letter')
    .matches(/\d/)
    .withMessage('Password must contain a number'),
  body('role')
    .optional()
    .isIn(Object.values(ROLES))
    .withMessage('Role must be student, warden or admin'),
  body('phone').optional({ values: 'falsy' }).trim().isLength({ max: 20 }),
  body('rollNumber').optional({ values: 'falsy' }).trim().isLength({ max: 20 }),
  body('department').optional({ values: 'falsy' }).trim().isLength({ max: 80 }),
  body('year').optional({ values: 'falsy' }).isInt({ min: 1, max: 5 }).toInt(),
  body('hostel').optional({ values: 'falsy' }).trim().isLength({ max: 80 }),
  body('isActive').optional().isBoolean().toBoolean(),
];

const updateProfileRules = [
  body('name').optional().trim().notEmpty().withMessage('Name cannot be empty').isLength({ max: 80 }),
  body('phone').optional({ values: 'falsy' }).trim().isLength({ max: 20 }),
  body('department').optional({ values: 'falsy' }).trim().isLength({ max: 80 }),
  body('year').optional({ values: 'falsy' }).isInt({ min: 1, max: 5 }).toInt(),
];

module.exports = { createUserRules, updateUserRules, updateProfileRules };
