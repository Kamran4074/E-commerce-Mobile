import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

// Small vibrations that make taps feel physical. No-op on web; errors ignored
// (e.g. devices without a vibration motor).
const safe = (fn) => () => {
  if (Platform.OS === 'web') return;
  fn().catch(() => {});
};

export const tapFeedback = safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
export const selectionFeedback = safe(() => Haptics.selectionAsync());
export const successFeedback = safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
export const errorFeedback = safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error));
