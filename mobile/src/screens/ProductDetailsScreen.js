import { useState } from 'react';
import { Animated, FlatList, Image, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Button from '../components/Button';
import ProductCard from '../components/ProductCard';
import ReviewsSection from '../components/ReviewsSection';
import WishlistButton from '../components/WishlistButton';
import QuantityStepper from '../components/QuantityStepper';
import Rating from '../components/Rating';
import SectionHeader from '../components/SectionHeader';
import { Skeleton } from '../components/Skeleton';
import { ErrorState } from '../components/StateViews';
import useAsync from '../hooks/useAsync';
import { useBounceOnIncrease } from '../hooks/useTapAnimation';
import { errorFeedback, successFeedback } from '../utils/haptics';
import { useCart } from '../context/CartContext';
import * as API from '../services/endpoints';
import { discountPercent, formatPrice } from '../utils/format';
import { showError, showSuccess } from '../utils/toast';
import { shadow } from '../utils/theme';
import { useColors } from '../context/ThemeContext';

export default function ProductDetailsScreen({ route, navigation }) {
  const colors = useColors();
  const { id } = route.params;
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { addToCart, totalItems } = useCart();
  const { data, error, reload } = useAsync(() => API.getProduct(id), [id]);

  const [imageIndex, setImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const cartBounce = useBounceOnIncrease(totalItems); // cart icon pops when an item is added

  const imageHeight = Math.min(width, 480);

  const topButton = (icon, onPress, badge) => (
    <Pressable onPress={onPress} style={shadow} className="h-11 w-11 items-center justify-center rounded-full bg-card">
      <Animated.View style={badge !== undefined ? { transform: [{ scale: cartBounce }] } : undefined}>
        <Ionicons name={icon} size={22} color={colors.ink} />
      </Animated.View>
      {badge > 0 && (
        <Animated.View
          style={{ transform: [{ scale: cartBounce }] }}
          className="absolute -right-1 -top-1 h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1"
        >
          <Text className="text-[10px] font-bold text-white">{badge}</Text>
        </Animated.View>
      )}
    </Pressable>
  );

  const header = (
    <View style={{ top: insets.top + 8 }} className="absolute left-0 right-0 z-10 flex-row justify-between px-5">
      {topButton('arrow-back', () => navigation.goBack())}
      <View className="flex-row gap-3">
        {data?.product && <WishlistButton product={data.product} size={20} />}
        {topButton('bag-outline', () => navigation.navigate('Main', { screen: 'Cart' }), totalItems)}
      </View>
    </View>
  );

  if (error && !data) {
    return (
      <SafeAreaView className="flex-1 bg-surface">
        {header}
        <ErrorState message={error.message} onRetry={reload} />
      </SafeAreaView>
    );
  }

  if (!data) {
    return (
      <View className="flex-1 bg-surface">
        {header}
        <Skeleton width={width} height={imageHeight} radius={0} />
        <View className="p-5">
          <Skeleton width={100} height={14} style={{ marginBottom: 12 }} />
          <Skeleton width={width * 0.8} height={24} style={{ marginBottom: 12 }} />
          <Skeleton width={140} height={28} style={{ marginBottom: 24 }} />
          <Skeleton width={width - 40} height={80} />
        </View>
      </View>
    );
  }

  const { product, related } = data;
  const off = discountPercent(product.price, product.originalPrice);
  const outOfStock = product.stock === 0;

  const handleAdd = async () => {
    setAdding(true);
    try {
      await addToCart(product._id, quantity);
      successFeedback();
      showSuccess('Added to cart', `${quantity} × ${product.name}`);
    } catch (err) {
      errorFeedback();
      showError('Could not add to cart', err.message);
    } finally {
      setAdding(false);
    }
  };

  return (
    <View className="flex-1 bg-surface">
      {header}
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>
        {/* Image carousel */}
        <View className="bg-card">
          <FlatList
            data={product.images}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            keyExtractor={(uri) => uri}
            onMomentumScrollEnd={(e) => setImageIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
            renderItem={({ item }) => (
              <Image source={{ uri: item }} style={{ width, height: imageHeight }} className="bg-muted" resizeMode="cover" />
            )}
          />
          <View className="absolute bottom-4 left-0 right-0 flex-row justify-center">
            {product.images.map((uri, i) => (
              <View key={uri} className={`mx-1 h-2 rounded-full ${i === imageIndex ? 'w-6 bg-brand' : 'w-2 bg-white/80'}`} />
            ))}
          </View>
        </View>

        {/* Info */}
        <View className="-mt-6 rounded-t-3xl bg-surface px-5 pt-6">
          <View className="flex-row items-center justify-between">
            <Text className="text-sm font-medium uppercase tracking-wider text-brand">{product.brand}</Text>
            <Rating value={product.rating} count={product.numReviews} size={14} />
          </View>
          <Text className="mt-2 text-2xl font-bold text-ink">{product.name}</Text>

          <View className="mt-3 flex-row items-center">
            <Text className="text-3xl font-extrabold text-ink">{formatPrice(product.price)}</Text>
            {off > 0 && (
              <>
                <Text className="ml-3 text-base text-ink-muted line-through">{formatPrice(product.originalPrice)}</Text>
                <View className="ml-3 rounded-full bg-green-500/15 px-2.5 py-1">
                  <Text className="text-xs font-bold text-green-500">{off}% OFF</Text>
                </View>
              </>
            )}
          </View>

          <Text className={`mt-2 text-sm font-medium ${outOfStock ? 'text-red-500' : product.stock < 10 ? 'text-amber-600' : 'text-green-600'}`}>
            {outOfStock ? 'Out of stock' : product.stock < 10 ? `Only ${product.stock} left. Order soon!` : 'In stock'}
          </Text>

          <Text className="mb-2 mt-6 text-base font-bold text-ink">Description</Text>
          <Text className="text-[15px] leading-6 text-ink-soft">{product.description}</Text>

          {!outOfStock && (
            <View className="mt-6 flex-row items-center justify-between">
              <Text className="text-base font-bold text-ink">Quantity</Text>
              <QuantityStepper value={quantity} onChange={setQuantity} max={product.stock} />
            </View>
          )}
        </View>

        <ReviewsSection product={product} onChanged={reload} />

        {related.length > 0 && (
          <View className="mt-8">
            <SectionHeader title="You may also like" />
            <FlatList
              horizontal
              data={related}
              keyExtractor={(p) => p._id}
              showsHorizontalScrollIndicator={false}
              contentContainerClassName="gap-3 px-5 pb-2"
              renderItem={({ item }) => <ProductCard product={item} width={Math.min(180, width * 0.42)} />}
            />
          </View>
        )}
      </ScrollView>

      {/* Sticky bottom bar */}
      <View
        style={[shadow, { paddingBottom: Math.max(insets.bottom, 16) }]}
        className="absolute bottom-0 left-0 right-0 flex-row items-center border-t border-line bg-card px-5 pt-4"
      >
        <View className="mr-4">
          <Text className="text-xs text-ink-muted">Total</Text>
          <Text className="text-xl font-extrabold text-ink">{formatPrice(product.price * quantity)}</Text>
        </View>
        <View className="flex-1">
          <Button
            title={outOfStock ? 'Out of stock' : 'Add to Cart'}
            icon="bag-add-outline"
            onPress={handleAdd}
            loading={adding}
            disabled={outOfStock}
          />
        </View>
      </View>
    </View>
  );
}
