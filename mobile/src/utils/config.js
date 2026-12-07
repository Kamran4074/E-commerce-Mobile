import Constants from 'expo-constants';
import { Platform } from 'react-native';

// How the app finds the backend:
// 1. EXPO_PUBLIC_API_URL from mobile/.env, if set (e.g. a deployed URL)
// 2. otherwise the same machine that runs the Expo dev server, port 5000
//    (so a real phone on the same Wi-Fi works without any config)
// 3. fallback: Android emulator → 10.0.2.2, everything else → localhost
function resolveApiUrl() {
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL;

  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  if (host) return `http://${host}:5000/api`;

  return Platform.OS === 'android' ? 'http://10.0.2.2:5000/api' : 'http://localhost:5000/api';
}

export const API_URL = resolveApiUrl();

// Keep in sync with backend/src/controllers/orderController.js
export const FREE_SHIPPING_MIN = 999;
export const SHIPPING_FEE = 49;
