import { useEffect, useRef, useState } from 'react';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import PressableScale from './PressableScale';

const BANNERS = [
  { title: 'Mega Sale', text: 'Up to 50% off on top brands', color: '#4F46E5', icon: 'flash', params: { offers: true } },
  { title: 'New Season', text: 'Fresh fashion picks for you', color: '#0F766E', icon: 'shirt', params: { category: 'Fashion' } },
  { title: 'Tech Week', text: 'Gadgets you will love', color: '#BE123C', icon: 'headset', params: { category: 'Electronics' } },
];

// Swipeable banners that auto-advance every 4 s, with page dots
export default function HeroBanner({ onPress }) {
  const { width } = useWindowDimensions();
  const scrollRef = useRef(null);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      const next = (index + 1) % BANNERS.length;
      scrollRef.current?.scrollTo({ x: next * width, animated: true });
      setIndex(next);
    }, 4000);
    return () => clearInterval(timer);
  }, [index, width]);

  return (
    <View className="mb-6">
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
      >
        {BANNERS.map((b) => (
          <View key={b.title} style={{ width }} className="px-5">
            <PressableScale onPress={() => onPress(b.params)} scaleTo={0.98}>
              <View style={{ backgroundColor: b.color }} className="h-40 flex-row items-center overflow-hidden rounded-3xl p-6">
                <View className="flex-1">
                  <Text className="text-xs font-semibold uppercase tracking-widest text-white/70">Limited time</Text>
                  <Text className="mt-1 text-2xl font-extrabold text-white">{b.title}</Text>
                  <Text className="mt-1 text-sm text-white/90">{b.text}</Text>
                  <View className="mt-3 self-start rounded-full bg-white px-4 py-1.5">
                    <Text style={{ color: b.color }} className="text-xs font-bold">
                      Shop now
                    </Text>
                  </View>
                </View>
                <Ionicons name={b.icon} size={84} color="rgba(255,255,255,0.25)" />
              </View>
            </PressableScale>
          </View>
        ))}
      </ScrollView>
      <View className="mt-3 flex-row justify-center">
        {BANNERS.map((b, i) => (
          <View key={b.title} className={`mx-1 h-2 rounded-full ${i === index ? 'w-6 bg-brand' : 'w-2 bg-line'}`} />
        ))}
      </View>
    </View>
  );
}
