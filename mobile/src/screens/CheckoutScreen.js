import { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Button from '../components/Button';
import Input from '../components/Input';
import OrderSummary, { shippingFor } from '../components/OrderSummary';
import { EmptyState } from '../components/StateViews';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import * as API from '../services/endpoints';
import { notifyLocal } from '../services/notifications';
import { formatPrice } from '../utils/format';
import { validateAddress } from '../utils/validation';
import { showError, showSuccess } from '../utils/toast';
import { useColors } from '../context/ThemeContext';

const PAYMENT_METHODS = [
  { value: 'COD', label: 'Cash on Delivery', icon: 'cash-outline' },
  { value: 'CARD', label: 'Card (demo, no real charge)', icon: 'card-outline' },
];

export default function CheckoutScreen({ navigation }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { items, totalItems, totalPrice, resetCart } = useCart();

  const [form, setForm] = useState({ fullName: user?.name || '', phone: '', address: '', city: '', state: '', pincode: '' });
  const [errors, setErrors] = useState({});
  const [payment, setPayment] = useState('COD');
  const [placing, setPlacing] = useState(false);

  const set = (key) => (value) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const placeOrder = async () => {
    const found = validateAddress(form);
    setErrors(found);
    if (Object.keys(found).length) {
      showError('Please check your address details');
      return;
    }

    setPlacing(true);
    try {
      const { order } = await API.placeOrder({ shippingAddress: form, paymentMethod: payment });
      resetCart();
      notifyLocal('Order placed! 🎉', `Order #${order._id.slice(-6).toUpperCase()} · ${formatPrice(order.totalAmount)}. We'll notify you when it ships.`);
      showSuccess('Order placed! 🎉', `Total ${formatPrice(order.totalAmount)}`);
      // Back to the tabs, on the Profile tab where order history is shown
      navigation.reset({ index: 0, routes: [{ name: 'Main', params: { screen: 'Profile' } }] });
    } catch (err) {
      showError('Order failed', err.message);
      setPlacing(false);
    }
  };

  if (!items.length) {
    return (
      <EmptyState
        icon="bag-outline"
        title="Nothing to check out"
        message="Your cart is empty."
        actionTitle="Go Shopping"
        onAction={() => navigation.navigate('Main', { screen: 'Shop' })}
      />
    );
  }

  return (
    <KeyboardAvoidingView className="flex-1 bg-surface" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerClassName="p-5" keyboardShouldPersistTaps="handled">
        <Text className="mb-3 text-lg font-bold text-ink">Shipping address</Text>
        <View className="mb-6 rounded-2xl bg-card p-4 pb-0">
          <Input label="Full name" icon="person-outline" autoCapitalize="words" value={form.fullName} onChangeText={set('fullName')} error={errors.fullName} />
          <Input label="Phone" icon="call-outline" keyboardType="number-pad" maxLength={10} placeholder="10-digit mobile" value={form.phone} onChangeText={set('phone')} error={errors.phone} />
          <Input label="Address" icon="home-outline" autoCapitalize="sentences" placeholder="House no, street, area" value={form.address} onChangeText={set('address')} error={errors.address} />
          <View className="flex-row gap-3">
            <Input className="flex-1" label="City" autoCapitalize="words" value={form.city} onChangeText={set('city')} error={errors.city} />
            <Input className="flex-1" label="State" autoCapitalize="words" value={form.state} onChangeText={set('state')} error={errors.state} />
          </View>
          <Input label="Pincode" icon="location-outline" keyboardType="number-pad" maxLength={6} value={form.pincode} onChangeText={set('pincode')} error={errors.pincode} />
        </View>

        <Text className="mb-3 text-lg font-bold text-ink">Payment method</Text>
        <View className="mb-6 rounded-2xl bg-card p-2">
          {PAYMENT_METHODS.map((m) => {
            const active = payment === m.value;
            return (
              <Pressable key={m.value} onPress={() => setPayment(m.value)} className={`flex-row items-center rounded-xl p-3 ${active ? 'bg-brand-light' : ''}`}>
                <Ionicons name={m.icon} size={22} color={active ? colors.brand : colors.inkSoft} />
                <Text className={`ml-3 flex-1 text-sm ${active ? 'font-semibold text-brand' : 'text-ink-soft'}`}>{m.label}</Text>
                <Ionicons name={active ? 'radio-button-on' : 'radio-button-off'} size={20} color={active ? colors.brand : colors.inkMuted} />
              </Pressable>
            );
          })}
        </View>

        <Text className="mb-3 text-lg font-bold text-ink">Order summary</Text>
        <View className="mb-3 rounded-2xl bg-card p-4">
          {items.map(({ product, quantity }) => (
            <View key={product._id} className="mb-3 flex-row items-center">
              <Image source={{ uri: product.images?.[0] }} className="h-12 w-12 rounded-lg bg-muted" />
              <Text className="ml-3 flex-1 text-sm text-ink" numberOfLines={1}>
                {product.name} × {quantity}
              </Text>
              <Text className="text-sm font-semibold text-ink">{formatPrice(product.price * quantity)}</Text>
            </View>
          ))}
        </View>
        <OrderSummary subtotal={totalPrice} totalItems={totalItems} />
      </ScrollView>

      <View style={{ paddingBottom: Math.max(insets.bottom, 16) }} className="border-t border-line bg-card px-5 pt-4">
        <Button
          title={`Place Order · ${formatPrice(totalPrice + shippingFor(totalPrice))}`}
          icon="checkmark-circle-outline"
          onPress={placeOrder}
          loading={placing}
        />
      </View>
    </KeyboardAvoidingView>
  );
}
