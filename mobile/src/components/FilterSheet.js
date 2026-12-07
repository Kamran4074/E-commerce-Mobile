import { useEffect, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import Chip from './Chip';
import Button from './Button';

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'rating', label: 'Top Rated' },
];

export const PRICE_RANGES = [
  { label: 'Any price' },
  { label: 'Under ₹1,000', maxPrice: 999 },
  { label: '₹1,000 – ₹3,000', minPrice: 1000, maxPrice: 3000 },
  { label: 'Above ₹3,000', minPrice: 3001 },
];

// Bottom sheet with sort + price filters. Changes apply only when the user taps "Apply".
export default function FilterSheet({ visible, onClose, sort, priceIndex, onApply }) {
  const [draftSort, setDraftSort] = useState(sort);
  const [draftPrice, setDraftPrice] = useState(priceIndex);

  useEffect(() => {
    if (visible) {
      setDraftSort(sort);
      setDraftPrice(priceIndex);
    }
  }, [visible, sort, priceIndex]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable className="flex-1 bg-black/40" onPress={onClose} />
      <View className="rounded-t-3xl bg-card px-5 pb-10 pt-3">
        <View className="mb-4 h-1.5 w-12 self-center rounded-full bg-line" />
        <Text className="mb-5 text-xl font-bold text-ink">Sort & Filter</Text>

        <Text className="mb-3 text-sm font-semibold text-ink-soft">Sort by</Text>
        <View className="mb-6 flex-row flex-wrap gap-y-2">
          {SORT_OPTIONS.map((o) => (
            <Chip key={o.value} label={o.label} active={draftSort === o.value} onPress={() => setDraftSort(o.value)} />
          ))}
        </View>

        <Text className="mb-3 text-sm font-semibold text-ink-soft">Price</Text>
        <View className="mb-8 flex-row flex-wrap gap-y-2">
          {PRICE_RANGES.map((p, i) => (
            <Chip key={p.label} label={p.label} active={draftPrice === i} onPress={() => setDraftPrice(i)} />
          ))}
        </View>

        <View className="flex-row gap-3">
          <View className="flex-1">
            <Button title="Reset" variant="outline" onPress={() => onApply('newest', 0)} />
          </View>
          <View className="flex-1">
            <Button title="Apply" onPress={() => onApply(draftSort, draftPrice)} />
          </View>
        </View>
      </View>
    </Modal>
  );
}
