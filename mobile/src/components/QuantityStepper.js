import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '../context/ThemeContext';
import { selectionFeedback } from '../utils/haptics';

export default function QuantityStepper({ value, onChange, min = 1, max = 99, disabled }) {
  const colors = useColors();
  const btn = (icon, next, isOff) => (
    <Pressable
      onPress={() => {
        selectionFeedback();
        onChange(next);
      }}
      disabled={disabled || isOff}
      hitSlop={6}
      className="h-8 w-8 items-center justify-center rounded-full bg-card"
      style={{ opacity: disabled || isOff ? 0.4 : 1 }}
    >
      <Ionicons name={icon} size={16} color={colors.ink} />
    </Pressable>
  );

  return (
    <View className="flex-row items-center rounded-full bg-muted p-1">
      {btn('remove', value - 1, value <= min)}
      <Text className="w-8 text-center text-base font-semibold text-ink">{value}</Text>
      {btn('add', value + 1, value >= max)}
    </View>
  );
}
