const express = require('express');
const {
  register,
  login,
  me,
  logout,
  changePassword,
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { authLimiter } = require('../middleware/rateLimiter');
const {
  registerRules,
  loginRules,
  changePasswordRules,
} = require('../validators/authValidators');

const router = express.Router();

router.post('/register', authLimiter, registerRules, validate, register);
router.post('/login', authLimiter, loginRules, validate, login);
router.get('/me', protect, me);
router.post('/logout', protect, logout);
router.patch('/password', protect, changePasswordRules, validate, changePassword);

module.exports = router;
