const express = require('express');
const {
  createRequest,
  listRequests,
  getRequest,
  approveRequest,
  rejectRequest,
  cancelRequest,
} = require('../controllers/roomChangeController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { objectIdParam, paginationRules, sortRule } = require('../validators/common');
const {
  createRoomChangeRules,
  approveRoomChangeRules,
  rejectRoomChangeRules,
  listRoomChangeRules,
} = require('../validators/roomChangeValidators');
const { ROLES } = require('../config/constants');

const router = express.Router();

router.use(protect);

router.post('/', authorize(ROLES.STUDENT), createRoomChangeRules, validate, createRequest);

router.get(
  '/',
  paginationRules,
  sortRule,
  listRoomChangeRules,
  validate,
  listRequests
);
router.get('/:id', objectIdParam(), validate, getRequest);

router.patch(
  '/:id/approve',
  authorize(ROLES.WARDEN, ROLES.ADMIN),
  objectIdParam(),
  approveRoomChangeRules,
  validate,
  approveRequest
);
router.patch(
  '/:id/reject',
  authorize(ROLES.WARDEN, ROLES.ADMIN),
  objectIdParam(),
  rejectRoomChangeRules,
  validate,
  rejectRequest
);
router.patch(
  '/:id/cancel',
  authorize(ROLES.STUDENT),
  objectIdParam(),
  validate,
  cancelRequest
);

module.exports = router;
