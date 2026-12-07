import { ActivityIndicator, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Button from './Button';
import { useColors } from '../context/ThemeContext';

export function Loader() {
  const colors = useColors();
  return (
    <View className="flex-1 items-center justify-center bg-surface">
      <ActivityIndicator size="large" color={colors.brand} />
    </View>
  );
}

export function EmptyState({ icon = 'cube-outline', title, message, actionTitle, onAction }) {
  const colors = useColors();
  return (
    <View className="flex-1 items-center justify-center px-10 py-16">
      <View className="mb-4 h-20 w-20 items-center justify-center rounded-full bg-brand-light">
        <Ionicons name={icon} size={36} color={colors.brand} />
      </View>
      <Text className="mb-1 text-center text-lg font-bold text-ink">{title}</Text>
      {message && <Text className="mb-6 text-center text-sm text-ink-muted">{message}</Text>}
      {actionTitle && <Button title={actionTitle} onPress={onAction} className="px-8" />}
    </View>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <EmptyState
      icon="cloud-offline-outline"
      title="Something went wrong"
      message={message}
      actionTitle={onRetry ? 'Try again' : undefined}
      onAction={onRetry}
    />
  );
}
