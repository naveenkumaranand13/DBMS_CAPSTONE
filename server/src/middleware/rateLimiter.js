const rateLimit = require('express-rate-limit');

/**
 * Protect the login/register endpoints from brute-force attempts.
 * Applied only to auth mutations, not to /me or logout.
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many attempts. Please wait 15 minutes and try again.',
  },
});

module.exports = { authLimiter };
