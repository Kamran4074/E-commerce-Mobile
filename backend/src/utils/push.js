// Sends a push notification through Expo's push service (plain HTTPS, no SDK needed).
// Works with tokens from expo-notifications' getExpoPushTokenAsync().
// Never throws: a failed notification must not break the request that triggered it.
const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

const isExpoToken = (token) => typeof token === 'string' && /^Expo(nent)?PushToken\[.+\]$/.test(token);

async function sendPush(token, title, body, data = {}) {
  if (!isExpoToken(token) || process.env.NODE_ENV === 'test') return false;
  try {
    const res = await fetch(EXPO_PUSH_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ to: token, title, body, data, sound: 'default' }),
    });
    return res.ok;
  } catch (err) {
    console.error('Push notification failed:', err.message);
    return false;
  }
}

module.exports = { sendPush, isExpoToken };
