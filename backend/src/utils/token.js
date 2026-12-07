const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const RefreshToken = require('../models/RefreshToken');
const httpError = require('./httpError');

const hash = (value) => crypto.createHash('sha256').update(value).digest('hex');

// Access token: short-lived signed JWT sent with every API request.
function signAccessToken(userId) {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: process.env.ACCESS_TOKEN_EXPIRES_IN || '15m',
  });
}

// Refresh token: long-lived random string (not a JWT), only used at POST /refresh.
// It is stored hashed in the DB, so the server can revoke it at any time.
async function createRefreshToken(userId) {
  const token = crypto.randomBytes(48).toString('hex');
  const days = Number(process.env.REFRESH_TOKEN_DAYS) || 7;
  await RefreshToken.create({
    user: userId,
    tokenHash: hash(token),
    expiresAt: new Date(Date.now() + days * 24 * 60 * 60 * 1000),
  });
  return token;
}

async function issueTokens(userId) {
  return { accessToken: signAccessToken(userId), refreshToken: await createRefreshToken(userId) };
}

// Rotation: a refresh token works exactly once. Using it revokes it and returns a new pair.
// If an already-used token shows up again, someone may have stolen it, so every
// session of that user is revoked and they must log in again.
async function rotateRefreshToken(rawToken) {
  const stored = await RefreshToken.findOne({ tokenHash: hash(rawToken) });
  if (!stored) throw httpError(401, 'Invalid refresh token');

  if (stored.revokedAt) {
    await revokeAllForUser(stored.user);
    throw httpError(401, 'Refresh token reuse detected, please log in again');
  }
  if (stored.expiresAt < new Date()) throw httpError(401, 'Refresh token expired, please log in again');

  // Atomic "use once": if two requests race with the same token, only one wins
  const claimed = await RefreshToken.findOneAndUpdate(
    { _id: stored._id, revokedAt: null },
    { revokedAt: new Date() }
  );
  if (!claimed) {
    await revokeAllForUser(stored.user);
    throw httpError(401, 'Refresh token reuse detected, please log in again');
  }

  return { userId: stored.user, ...(await issueTokens(stored.user)) };
}

async function revokeRefreshToken(rawToken) {
  await RefreshToken.updateOne({ tokenHash: hash(rawToken), revokedAt: null }, { revokedAt: new Date() });
}

async function revokeAllForUser(userId) {
  await RefreshToken.updateMany({ user: userId, revokedAt: null }, { revokedAt: new Date() });
}

module.exports = { signAccessToken, issueTokens, rotateRefreshToken, revokeRefreshToken, revokeAllForUser };
