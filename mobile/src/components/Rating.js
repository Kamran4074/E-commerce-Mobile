import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '../context/ThemeContext';

export default function Rating({ value = 0, count, size = 12 }) {
  const colors = useColors();
  return (
    <View className="flex-row items-center">
      <Ionicons name="star" size={size} color={colors.star} />
      <Text className="ml-1 text-xs font-semibold text-ink">{Number(value).toFixed(1)}</Text>
      {count !== undefined && <Text className="ml-1 text-xs text-ink-muted">({count})</Text>}
    </View>
  );
}
