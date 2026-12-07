import { Pressable, Text } from 'react-native';

export default function Chip({ label, active, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      className={`mr-2 rounded-full border px-4 py-2 ${active ? 'border-brand bg-brand' : 'border-line bg-card'}`}
    >
      <Text className={`text-sm font-medium ${active ? 'text-white' : 'text-ink-soft'}`}>{label}</Text>
    </Pressable>
  );
}
