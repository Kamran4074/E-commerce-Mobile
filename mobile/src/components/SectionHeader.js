import { Pressable, Text, View } from 'react-native';

export default function SectionHeader({ title, subtitle, onSeeAll }) {
  return (
    <View className="mb-3 flex-row items-end justify-between px-5">
      <View>
        <Text className="text-lg font-bold text-ink">{title}</Text>
        {subtitle && <Text className="text-xs text-ink-muted">{subtitle}</Text>}
      </View>
      {onSeeAll && (
        <Pressable onPress={onSeeAll} hitSlop={10}>
          <Text className="text-sm font-semibold text-brand">See all</Text>
        </Pressable>
      )}
    </View>
  );
}
