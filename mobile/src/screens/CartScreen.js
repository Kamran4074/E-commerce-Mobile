import { useCallback, useState } from 'react';
import { FlatList, Image, Pressable, RefreshControl, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Button from '../components/Button';
import OrderSummary from '../components/OrderSummary';
import QuantityStepper from '../components/QuantityStepper';
import { EmptyState, Loader } from '../components/StateViews';
import { useCart } from '../context/CartContext';
import { formatPrice } from '../utils/format';
import { showError, showSuccess } from '../utils/toast';
import { shadow } from '../utils/theme';
import { useColors } from '../context/ThemeContext';

export default function CartScreen({ navigation }) {
  const colors = useColors();
  const { items, totalItems, totalPrice, loading, refreshCart, updateQuantity, removeFromCart } = useCart();
  const [busyId, setBusyId] = useState(null); // item currently being updated
  const [refreshing, setRefreshing] = useState(false);
  const [loadedOnce, setLoadedOnce] = useState(false);

  // Refresh whenever the tab is opened (stock / prices may have changed)
  useFocusEffect(
    useCallback(() => {
      refreshCart()
        .catch((err) => showError('Could not load cart', err.message))
        .finally(() => setLoadedOnce(true));
    }, [refreshCart])
  );

  const run = async (productId, action, successMsg) => {
    setBusyId(productId);
    try {
      await action();
      if (successMsg) showSuccess(successMsg);
    } catch (err) {
      showError('Update failed', err.message);
    } finally {
      setBusyId(null);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshCart().catch(() => {});
    setRefreshing(false);
  };

  if (loading && !loadedOnce && !items.length) return <Loader />;

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={['top']}>
      <View className="px-5 pb-4 pt-2">
        <Text className="text-2xl font-extrabold text-ink">My Cart</Text>
        {items.length > 0 && <Text className="text-sm text-ink-muted">{totalItems} items</Text>}
      </View>

      {items.length === 0 ? (
        <EmptyState
          icon="bag-outline"
          title="Your cart is empty"
          message="Looks like you haven't added anything yet."
          actionTitle="Start Shopping"
          onAction={() => navigation.navigate('Shop')}
        />
      ) : (
        <>
          <FlatList
            data={items}
            keyExtractor={(i) => i.product._id}
            contentContainerClassName="px-5 pb-4"
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand} />}
            renderItem={({ item }) => {
              const { product, quantity } = item;
              const busy = busyId === product._id;
              return (
                <View style={[shadow, { opacity: busy ? 0.6 : 1 }]} className="mb-3 flex-row rounded-2xl bg-card p-3">
                  <Pressable onPress={() => navigation.navigate('ProductDetails', { id: product._id })}>
                    <Image source={{ uri: product.images?.[0] }} className="h-24 w-24 rounded-xl bg-muted" />
                  </Pressable>
                  <View className="ml-3 flex-1 justify-between">
                    <View className="flex-row">
                      <Text className="flex-1 text-sm font-semibold text-ink" numberOfLines={2}>
                        {product.name}
                      </Text>
                      <Pressable
                        hitSlop={10}
                        disabled={busy}
                        onPress={() => run(product._id, () => removeFromCart(product._id), 'Item removed')}
                      >
                        <Ionicons name="trash-outline" size={20} color={colors.danger} />
                      </Pressable>
                    </View>
                    <View className="flex-row items-center justify-between">
                      <Text className="text-base font-bold text-ink">{formatPrice(product.price * quantity)}</Text>
                      <QuantityStepper
                        value={quantity}
                        max={product.stock}
                        disabled={busy}
                        onChange={(q) => run(product._id, () => updateQuantity(product._id, q))}
                      />
                    </View>
                  </View>
                </View>
              );
            }}
            ListFooterComponent={<OrderSummary subtotal={totalPrice} totalItems={totalItems} />}
          />
          <View className="border-t border-line bg-card px-5 py-4">
            <Button title="Proceed to Checkout" icon="arrow-forward" onPress={() => navigation.navigate('Checkout')} />
          </View>
        </>
      )}
    </SafeAreaView>
  );
}
