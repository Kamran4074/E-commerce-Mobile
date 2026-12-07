import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import api from './api';

// Show notifications as a banner even while the app is open
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

let permissionGranted = null;

// Android needs a channel before it shows the permission prompt or gives a push token
async function ensurePermission() {
  if (Platform.OS === 'web') return false;
  if (permissionGranted !== null) return permissionGranted;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Orders',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
  let { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') ({ status } = await Notifications.requestPermissionsAsync());
  permissionGranted = status === 'granted';
  return permissionGranted;
}

// LOCAL notification (works in Expo Go): e.g. "Order placed!" right after checkout
export async function notifyLocal(title, body) {
  try {
    if (!(await ensurePermission())) return;
    await Notifications.scheduleNotificationAsync({ content: { title, body }, trigger: null });
  } catch {
    // notifications are a nice-to-have; never break the flow
  }
}

// REMOTE push: get this device's Expo push token and send it to the backend, which uses it
// when an admin changes an order status. Needs an EAS projectId and (on Android) a development
// build; in Expo Go this quietly does nothing.
export async function registerForPush() {
  try {
    if (!(await ensurePermission())) return null;
    const projectId = Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
    if (!projectId) return null;
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    await api.put('/push-token', { token });
    return token;
  } catch {
    return null;
  }
}

// On logout: stop sending pushes to this device
export async function unregisterPush() {
  await api.delete('/push-token').catch(() => {});
}
