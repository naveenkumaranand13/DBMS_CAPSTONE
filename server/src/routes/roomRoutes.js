const express = require('express');
const {
  listRooms,
  getRoomMeta,
  getRoom,
  getRoomBeds,
  createRoom,
  updateRoom,
  deleteRoom,
} = require('../controllers/roomController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { objectIdParam, paginationRules, sortRule } = require('../validators/common');
const {
  createRoomRules,
  updateRoomRules,
  listRoomRules,
} = require('../validators/roomValidators');
const { ROLES } = require('../config/constants');

const router = express.Router();

router.use(protect);

router.get('/meta', getRoomMeta);
router.get('/', paginationRules, sortRule, listRoomRules, validate, listRooms);

router.get('/:id', objectIdParam(), validate, getRoom);
router.get('/:id/beds', objectIdParam(), validate, getRoomBeds);

router.post('/', authorize(ROLES.ADMIN), createRoomRules, validate, createRoom);
router.patch(
  '/:id',
  authorize(ROLES.ADMIN),
  objectIdParam(),
  updateRoomRules,
  validate,
  updateRoom
);
router.delete('/:id', authorize(ROLES.ADMIN), objectIdParam(), validate, deleteRoom);

module.exports = router;
