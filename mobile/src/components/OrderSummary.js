import { Text, View } from 'react-native';
import { formatPrice } from '../utils/format';
import { FREE_SHIPPING_MIN, SHIPPING_FEE } from '../utils/config';

// Same rule as the backend: free shipping at or above ₹999
export const shippingFor = (subtotal) => (subtotal >= FREE_SHIPPING_MIN ? 0 : SHIPPING_FEE);

export default function OrderSummary({ subtotal, totalItems }) {
  const shipping = shippingFor(subtotal);
  const row = (label, value, bold) => (
    <View className="mb-2 flex-row justify-between">
      <Text className={bold ? 'text-base font-bold text-ink' : 'text-sm text-ink-soft'}>{label}</Text>
      <Text className={bold ? 'text-base font-extrabold text-ink' : 'text-sm font-medium text-ink'}>{value}</Text>
    </View>
  );

  return (
    <View className="rounded-2xl bg-card p-4">
      {row(`Subtotal (${totalItems} items)`, formatPrice(subtotal))}
      {row('Shipping', shipping === 0 ? 'FREE' : formatPrice(shipping))}
      {shipping > 0 && (
        <Text className="mb-2 text-xs text-brand">Add {formatPrice(FREE_SHIPPING_MIN - subtotal)} more for free shipping</Text>
      )}
      <View className="my-2 h-px bg-muted" />
      {row('Total', formatPrice(subtotal + shipping), true)}
    </View>
  );
}
