const crypto = require('crypto');
const User = require('../models/User');
const httpError = require('../utils/httpError');
const { issueTokens, rotateRefreshToken, revokeRefreshToken, revokeAllForUser } = require('../utils/token');
const { isDev } = require('../utils/env');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

// Rejects non-string values such as {"$ne": null}, which could otherwise
// be passed into MongoDB queries (NoSQL injection) or crash the handler.
function requireStrings(body, fields) {
  for (const f of fields) {
    if (typeof body[f] !== 'string' || !body[f].trim()) {
      throw httpError(400, `${fields.join(', ')} ${fields.length > 1 ? 'are' : 'is'} required`);
    }
  }
}

// POST /api/register
async function register(req, res) {
  const { name, email, password } = req.body || {};

  requireStrings(req.body || {}, ['name', 'email', 'password']);
  if (!EMAIL_REGEX.test(email)) throw httpError(400, 'Please enter a valid email');
  if (password.length < 6) throw httpError(400, 'Password must be at least 6 characters');

  const exists = await User.findOne({ email: email.toLowerCase() });
  if (exists) throw httpError(409, 'Email is already registered');

  const user = await User.create({ name, email, password });
  res.status(201).json({ success: true, ...(await issueTokens(user._id)), user });
}

// POST /api/login
async function login(req, res) {
  const { email, password } = req.body || {};
  requireStrings(req.body || {}, ['email', 'password']);

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !(await user.matchPassword(password))) {
    throw httpError(401, 'Invalid email or password');
  }

  res.json({ success: true, ...(await issueTokens(user._id)), user });
}

// POST /api/refresh   { refreshToken } → new { accessToken, refreshToken }
async function refresh(req, res) {
  requireStrings(req.body || {}, ['refreshToken']);
  const { accessToken, refreshToken } = await rotateRefreshToken(req.body.refreshToken);
  res.json({ success: true, accessToken, refreshToken });
}

// POST /api/logout   { refreshToken } → revokes that session on the server
async function logout(req, res) {
  requireStrings(req.body || {}, ['refreshToken']);
  await revokeRefreshToken(req.body.refreshToken);
  res.json({ success: true, message: 'Logged out' });
}

// GET /api/me
async function getMe(req, res) {
  res.json({ success: true, user: req.user });
}

// POST /api/forgot-password
// No email service in this project: the reset token is returned in the
// response ONLY when NODE_ENV is development/test, so the app/tester can use it.
async function forgotPassword(req, res) {
  const { email } = req.body || {};
  requireStrings(req.body || {}, ['email']);

  const user = await User.findOne({ email: email.toLowerCase() });
  const response = {
    success: true,
    message: 'If that email is registered, a reset link has been sent',
  };

  if (user) {
    const resetToken = crypto.randomBytes(20).toString('hex');
    user.resetPasswordToken = hashToken(resetToken);
    user.resetPasswordExpires = Date.now() + 15 * 60 * 1000; // 15 minutes
    await user.save();
    if (isDev()) response.resetToken = resetToken; // never on a real server
  }

  res.json(response);
}

// POST /api/reset-password
async function resetPassword(req, res) {
  const { token, password } = req.body || {};
  requireStrings(req.body || {}, ['token', 'password']);
  if (password.length < 6) throw httpError(400, 'Password must be at least 6 characters');

  const user = await User.findOne({
    resetPasswordToken: hashToken(token),
    resetPasswordExpires: { $gt: Date.now() },
  });
  if (!user) throw httpError(400, 'Reset token is invalid or has expired');

  user.password = password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();
  await revokeAllForUser(user._id); // password changed → log out every device

  res.json({ success: true, message: 'Password updated, please log in' });
}

module.exports = { register, login, refresh, logout, getMe, forgotPassword, resetPassword };
