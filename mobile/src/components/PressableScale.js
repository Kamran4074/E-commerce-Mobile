import { Animated, Pressable } from 'react-native';
import useTapAnimation from '../hooks/useTapAnimation';

// Pressable that shrinks slightly while pressed and grows slightly on hover.
// Used for buttons, banners and category tiles.
export default function PressableScale({ children, style, disabled, onPress, scaleTo = 0.96, hoverScale = 1.02, ...rest }) {
  const { press, hover, handlers } = useTapAnimation();

  const pressScale = press.interpolate({ inputRange: [0, 1], outputRange: [1, scaleTo] });
  const hoverGrow = hover.interpolate({ inputRange: [0, 1], outputRange: [1, hoverScale] });

  return (
    <Pressable onPress={onPress} disabled={disabled} {...handlers} {...rest}>
      <Animated.View style={[style, { transform: [{ scale: pressScale }, { scale: hoverGrow }] }]}>{children}</Animated.View>
    </Pressable>
  );
}
