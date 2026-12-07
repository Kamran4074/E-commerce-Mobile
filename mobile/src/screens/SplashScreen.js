import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import * as NativeSplash from 'expo-splash-screen';

// Logo pops in, then name and tagline fade up. Calls onFinish when done.
// Expo's native splash is kept visible until this screen is drawn (see App.js),
// and the animation starts only after it's hidden, so the animation is never skipped.
export default function SplashScreen({ onFinish }) {
  const logoScale = useRef(new Animated.Value(0.3)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const textY = useRef(new Animated.Value(20)).current;
  const finishRef = useRef(onFinish);
  finishRef.current = onFinish; // latest callback without restarting the animation
  const [ready, setReady] = useState(false);

  // First frame of this screen is on screen → hide the native splash, then animate
  const handleLayout = () => {
    if (ready) return;
    NativeSplash.hideAsync()
      .catch(() => {})
      .finally(() => setReady(true));
  };

  useEffect(() => {
    if (!ready) return undefined;

    const animation = Animated.sequence([
      Animated.parallel([
        Animated.spring(logoScale, { toValue: 1, friction: 5, useNativeDriver: true }),
        Animated.timing(logoOpacity, { toValue: 1, duration: 400, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(textOpacity, { toValue: 1, duration: 500, useNativeDriver: true }),
        Animated.timing(textY, { toValue: 0, duration: 500, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ]),
      Animated.delay(800),
    ]);

    // Only move on if the animation really completed (not when it was interrupted)
    animation.start(({ finished }) => {
      if (finished) finishRef.current?.();
    });
    // Safety net: never get stuck on the splash, even if the animation is interrupted
    const fallback = setTimeout(() => finishRef.current?.(), 4000);
    return () => {
      animation.stop();
      clearTimeout(fallback);
    };
  }, [ready, logoScale, logoOpacity, textOpacity, textY]);

  return (
    <View className="flex-1 items-center justify-center bg-brand" onLayout={handleLayout}>
      <StatusBar style="light" />
      <Animated.View
        style={{ opacity: logoOpacity, transform: [{ scale: logoScale }] }}
        className="mb-6 h-28 w-28 items-center justify-center rounded-[32px] bg-white"
      >
        <Ionicons name="bag-handle" size={60} color="#4F46E5" />
      </Animated.View>
      <Animated.View style={{ opacity: textOpacity, transform: [{ translateY: textY }] }} className="items-center">
        <Text className="text-4xl font-extrabold tracking-tight text-white">ShopEase</Text>
        <Text className="mt-2 text-base text-indigo-100">Shop smarter. Live better.</Text>
      </Animated.View>
    </View>
  );
}
