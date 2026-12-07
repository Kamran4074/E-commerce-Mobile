const jwt = require('jsonwebtoken');
const User = require('../models/User');
const httpError = require('../utils/httpError');

// Protects routes: requires "Authorization: Bearer <token>"
async function protect(req, _res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw httpError(401, 'Not authorized, token missing');

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch (err) {
    // The app reacts to any 401 by calling POST /api/refresh once, then retrying
    if (err.name === 'TokenExpiredError') throw httpError(401, 'Access token expired');
    throw httpError(401, 'Not authorized, token invalid');
  }

  const user = await User.findById(payload.id);
  if (!user) throw httpError(401, 'Not authorized, user no longer exists');

  req.user = user;
  next();
}

// Use after protect: only admins may continue
function adminOnly(req, _res, next) {
  if (req.user?.role !== 'admin') throw httpError(403, 'Admin access only');
  next();
}

module.exports = { protect, adminOnly };
