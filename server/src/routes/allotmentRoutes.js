const express = require('express');
const {
  applyForRoom,
  listAllotments,
  getMyAllotment,
  getAllotment,
  approveAllotment,
  rejectAllotment,
  cancelAllotment,
  vacateAllotment,
} = require('../controllers/allotmentController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { objectIdParam, paginationRules, sortRule } = require('../validators/common');
const {
  applyRules,
  approveRules,
  rejectRules,
  listAllotmentRules,
  vacateRules,
} = require('../validators/allotmentValidators');
const { ROLES } = require('../config/constants');

const router = express.Router();

router.use(protect);

router.get('/me', authorize(ROLES.STUDENT), getMyAllotment);
router.post('/', authorize(ROLES.STUDENT), applyRules, validate, applyForRoom);

router.get(
  '/',
  paginationRules,
  sortRule,
  listAllotmentRules,
  validate,
  listAllotments
);

router.get('/:id', objectIdParam(), validate, getAllotment);

router.patch(
  '/:id/approve',
  authorize(ROLES.WARDEN, ROLES.ADMIN),
  objectIdParam(),
  approveRules,
  validate,
  approveAllotment
);
router.patch(
  '/:id/reject',
  authorize(ROLES.WARDEN, ROLES.ADMIN),
  objectIdParam(),
  rejectRules,
  validate,
  rejectAllotment
);
router.patch(
  '/:id/cancel',
  authorize(ROLES.STUDENT),
  objectIdParam(),
  validate,
  cancelAllotment
);
router.patch(
  '/:id/vacate',
  authorize(ROLES.STUDENT, ROLES.WARDEN, ROLES.ADMIN),
  objectIdParam(),
  vacateRules,
  validate,
  vacateAllotment
);

module.exports = router;
