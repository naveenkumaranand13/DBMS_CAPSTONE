const { param, query } = require('express-validator');

/** Reusable id-in-URL rule. */
const objectIdParam = (name = 'id') =>
  param(name).isMongoId().withMessage('That record id is not valid');

/** Shared page/limit rules. The controller clamps the values again. */
const paginationRules = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be 1 or more').toInt(),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
    .toInt(),
];

const sortRule = query('sort').optional().isString().withMessage('Sort must be a string');

module.exports = { objectIdParam, paginationRules, sortRule };
