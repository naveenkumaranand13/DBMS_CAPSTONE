const { body } = require('express-validator');

const passwordRule = (field = 'password') =>
  body(field)
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters')
    .matches(/[A-Za-z]/)
    .withMessage('Password must contain a letter')
    .matches(/\d/)
    .withMessage('Password must contain a number');

const registerRules = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 80 }),
  body('email')
    .trim()
    .isEmail()
    .withMessage('Enter a valid email address')
    .normalizeEmail(),
  passwordRule('password'),
  body('phone').optional({ values: 'falsy' }).trim().isLength({ max: 20 }),
  body('rollNumber').optional({ values: 'falsy' }).trim().isLength({ max: 20 }),
  body('department').optional({ values: 'falsy' }).trim().isLength({ max: 80 }),
  body('year')
    .optional({ values: 'falsy' })
    .isInt({ min: 1, max: 5 })
    .withMessage('Year must be between 1 and 5')
    .toInt(),
];

const loginRules = [
  body('email').trim().isEmail().withMessage('Enter a valid email address').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
];

const changePasswordRules = [
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  passwordRule('newPassword'),
];

module.exports = { registerRules, loginRules, changePasswordRules };
