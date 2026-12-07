import { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
import { useColors } from '../context/ThemeContext';

// Grey block that pulses while content is loading
export function Skeleton({ width, height, radius = 12, style }) {
  const colors = useColors();
  const opacity = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.4, duration: 700, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return <Animated.View style={[{ width, height, borderRadius: radius, backgroundColor: colors.line, opacity }, style]} />;
}

export function ProductCardSkeleton({ width = 170 }) {
  return (
    <View style={{ width }} className="overflow-hidden rounded-2xl bg-card">
      <Skeleton width={width} height={width} radius={0} />
      <View className="p-3">
        <Skeleton width={width * 0.4} height={10} style={{ marginBottom: 8 }} />
        <Skeleton width={width * 0.85} height={14} style={{ marginBottom: 8 }} />
        <Skeleton width={width * 0.5} height={14} />
      </View>
    </View>
  );
}
