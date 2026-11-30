const express = require('express');
const {
  listUsers,
  getUser,
  createUser,
  updateUser,
  updateProfile,
  deleteUser,
} = require('../controllers/userController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { objectIdParam, paginationRules, sortRule } = require('../validators/common');
const {
  createUserRules,
  updateUserRules,
  updateProfileRules,
} = require('../validators/userValidators');
const { ROLES } = require('../config/constants');

const router = express.Router();

router.use(protect);

// Self-service profile - must be declared before /:id
router.patch('/profile', updateProfileRules, validate, updateProfile);

router.get('/', authorize(ROLES.ADMIN, ROLES.WARDEN), paginationRules, sortRule, validate, listUsers);
router.post('/', authorize(ROLES.ADMIN), createUserRules, validate, createUser);

router.get('/:id', authorize(ROLES.ADMIN, ROLES.WARDEN), objectIdParam(), validate, getUser);
router.patch('/:id', authorize(ROLES.ADMIN), objectIdParam(), updateUserRules, validate, updateUser);
router.delete('/:id', authorize(ROLES.ADMIN), objectIdParam(), validate, deleteUser);

module.exports = router;
