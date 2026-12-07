import { useRef } from 'react';
import { Animated, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useWishlist } from '../context/WishlistContext';
import { useColors } from '../context/ThemeContext';
import { tapFeedback } from '../utils/haptics';
import { showError, showSuccess } from '../utils/toast';
import { shadow } from '../utils/theme';

// Heart toggle with a little "pop" animation. Used on product cards and the details page.
export default function WishlistButton({ product, size = 18, style }) {
  const colors = useColors();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const scale = useRef(new Animated.Value(1)).current;
  const saved = isWishlisted(product._id);

  const onPress = async () => {
    tapFeedback();
    Animated.sequence([
      Animated.timing(scale, { toValue: 1.35, duration: 110, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, friction: 3, useNativeDriver: true }),
    ]).start();
    try {
      const nowSaved = await toggleWishlist(product);
      if (nowSaved) showSuccess('Added to wishlist');
    } catch (err) {
      showError('Wishlist update failed', err.message);
    }
  };

  return (
    <Pressable onPress={onPress} hitSlop={8} style={style}>
      <Animated.View
        style={[shadow, { transform: [{ scale }], width: size * 2, height: size * 2, borderRadius: size }]}
        className="items-center justify-center bg-card"
      >
        <Ionicons name={saved ? 'heart' : 'heart-outline'} size={size} color={saved ? colors.danger : colors.ink} />
      </Animated.View>
    </Pressable>
  );
}
