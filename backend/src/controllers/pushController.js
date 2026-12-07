const User = require('../models/User');
const httpError = require('../utils/httpError');
const { isExpoToken } = require('../utils/push');

// PUT /api/push-token   { token }   saves this device's Expo push token for the logged-in user
async function savePushToken(req, res) {
  const { token } = req.body || {};
  if (!isExpoToken(token)) throw httpError(400, 'A valid Expo push token is required');
  await User.updateOne({ _id: req.user._id }, { pushToken: token });
  res.json({ success: true, message: 'Push notifications enabled' });
}

// DELETE /api/push-token   (called on logout so this device stops getting notifications)
async function removePushToken(req, res) {
  await User.updateOne({ _id: req.user._id }, { pushToken: null });
  res.json({ success: true, message: 'Push notifications disabled' });
}

module.exports = { savePushToken, removePushToken };
