import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { StackActions, useNavigation } from '@react-navigation/native';
import Rating from './Rating';
import WishlistButton from './WishlistButton';
import useTapAnimation from '../hooks/useTapAnimation';
import { discountPercent, formatPrice } from '../utils/format';
import { tapFeedback } from '../utils/haptics';
import { shadow } from '../utils/theme';
import { useColors } from '../context/ThemeContext';

// Used in the home sliders and the product grid. `width` comes from the parent
// so the same card works in a horizontal list and in a responsive grid.
//
// Tap/hover effects:
//  - tap:   card shrinks a little, image zooms in and dims, light haptic tick
//  - hover: card lifts up and the image zooms in (mouse on web / trackpad on iPad)
export default function ProductCard({ product, width = 170, layout = 'grid' }) {
  const navigation = useNavigation();
  const colors = useColors();
  const { press, hover, handlers } = useTapAnimation();
  const off = discountPercent(product.price, product.originalPrice);

  // push (not navigate) so tapping a related product opens a new details page on top
  const open = () => {
    tapFeedback();
    navigation.dispatch(StackActions.push('ProductDetails', { id: product._id }));
  };

  const range = (anim, to, from = 1) => anim.interpolate({ inputRange: [0, 1], outputRange: [from, to] });
  const isList = layout === 'list';

  const cardStyle = {
    transform: [
      { translateY: range(hover, -4, 0) }, // lift on hover
      { scale: range(press, isList ? 0.98 : 0.96) }, // shrink on tap
    ],
  };
  const imageStyle = {
    transform: [{ scale: range(hover, 1.08) }, { scale: range(press, 1.05) }], // zoom
  };
  const dimStyle = { opacity: range(press, 0.08, 0) }; // darken image while pressed

  const image = (size, radius) => (
    <View style={{ width: size, height: size, borderRadius: radius, overflow: 'hidden', backgroundColor: colors.muted }}>
      <Animated.Image source={{ uri: product.images?.[0] }} style={[{ width: size, height: size }, imageStyle]} />
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#000' }, dimStyle]} />
    </View>
  );

  if (isList) {
    return (
      <Pressable onPress={open} {...handlers} style={{ marginBottom: 12 }}>
        <Animated.View style={[shadow, cardStyle]}>
          <View className="flex-row rounded-2xl bg-card p-3">
            {image(96, 12)}
            <View className="ml-3 flex-1 justify-between">
              <View>
                <Text className="text-xs text-ink-muted">{product.brand}</Text>
                <Text className="text-sm font-semibold text-ink" numberOfLines={2}>
                  {product.name}
                </Text>
              </View>
              <View className="flex-row items-center justify-between">
                <Rating value={product.rating} count={product.numReviews} />
                <WishlistButton product={product} size={14} />
              </View>
              <PriceRow price={product.price} originalPrice={product.originalPrice} off={off} />
            </View>
          </View>
        </Animated.View>
      </Pressable>
    );
  }

  return (
    <Pressable onPress={open} {...handlers}>
      <Animated.View style={[shadow, { width }, cardStyle]}>
        <View className="overflow-hidden rounded-2xl bg-card">
          <View>
            {image(width, 0)}
            <WishlistButton product={product} size={15} style={{ position: 'absolute', top: 8, right: 8 }} />
            {off > 0 && (
              <View className="absolute left-2 top-2 rounded-full bg-red-500 px-2 py-0.5">
                <Text className="text-[10px] font-bold text-white">{off}% OFF</Text>
              </View>
            )}
          </View>
          <View className="p-3">
            <Text className="text-xs text-ink-muted" numberOfLines={1}>
              {product.brand}
            </Text>
            <Text className="mb-1 h-10 text-sm font-semibold text-ink" numberOfLines={2}>
              {product.name}
            </Text>
            <Rating value={product.rating} />
            <View className="mt-1.5">
              <PriceRow price={product.price} originalPrice={product.originalPrice} />
            </View>
          </View>
        </View>
      </Animated.View>
    </Pressable>
  );
}

function PriceRow({ price, originalPrice, off }) {
  return (
    <View className="flex-row items-center">
      <Text className="text-base font-bold text-ink">{formatPrice(price)}</Text>
      {originalPrice > price && (
        <Text className="ml-2 text-xs text-ink-muted line-through">{formatPrice(originalPrice)}</Text>
      )}
      {off > 0 && <Text className="ml-2 text-xs font-semibold text-green-600">{off}% off</Text>}
    </View>
  );
}
