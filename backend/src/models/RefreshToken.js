const mongoose = require('mongoose');

// One document per issued refresh token. Only the SHA-256 hash is stored, so a
// database leak doesn't expose usable tokens.
// - revokedAt set  → token was used (rotated) or logged out; using it again = reuse alarm
// - expiresAt      → MongoDB TTL index deletes the document automatically after expiry
const refreshTokenSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true },
    revokedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('RefreshToken', refreshTokenSchema);
