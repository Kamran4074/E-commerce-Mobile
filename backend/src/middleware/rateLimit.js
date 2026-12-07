const { rateLimit } = require('express-rate-limit');

// Slows down password guessing / account spam: 20 auth requests per 15 min per IP.
// Disabled in tests, which call these routes many times.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: { success: false, message: 'Too many attempts, please try again in 15 minutes' },
});

module.exports = { authLimiter };
