import { useEffect, useRef } from 'react';
import { Animated, Platform } from 'react-native';

const useNativeDriver = Platform.OS !== 'web';
const spring = (value, toValue) =>
  Animated.spring(value, { toValue, useNativeDriver, speed: 40, bounciness: 6 }).start();

// Two animated values (0 → 1) for tap and hover. Spread `handlers` onto a <Pressable>
// and use `press` / `hover` in interpolations, e.g. press.interpolate({ inputRange: [0, 1], outputRange: [1, 0.96] }).
// Hover fires with a mouse (web) or trackpad/stylus (iPad). Phones only have tap.
export default function useTapAnimation() {
  const press = useRef(new Animated.Value(0)).current;
  const hover = useRef(new Animated.Value(0)).current;

  const handlers = {
    onPressIn: () => spring(press, 1),
    onPressOut: () => spring(press, 0),
    onHoverIn: () => spring(hover, 1),
    onHoverOut: () => spring(hover, 0),
  };

  return { press, hover, handlers };
}

// Quick "pop" (1 → 1.3 → 1) whenever `value` goes up, e.g. the cart count after Add to Cart
export function useBounceOnIncrease(value) {
  const scale = useRef(new Animated.Value(1)).current;
  const previous = useRef(value);

  useEffect(() => {
    if (value > previous.current) {
      Animated.sequence([
        Animated.timing(scale, { toValue: 1.3, duration: 120, useNativeDriver }),
        Animated.spring(scale, { toValue: 1, friction: 3, useNativeDriver }),
      ]).start();
    }
    previous.current = value;
  }, [value, scale]);

  return scale;
}
