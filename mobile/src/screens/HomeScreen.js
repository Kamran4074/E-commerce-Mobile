import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import HeroBanner from '../components/HeroBanner';
import PressableScale from '../components/PressableScale';
import ProductCard from '../components/ProductCard';
import SectionHeader from '../components/SectionHeader';
import { ProductCardSkeleton } from '../components/Skeleton';
import { ErrorState } from '../components/StateViews';
import useAsync from '../hooks/useAsync';
import { useAuth } from '../context/AuthContext';
import * as API from '../services/endpoints';
import { categoryIcon } from '../utils/categories';
import { useColors } from '../context/ThemeContext';

async function loadHome() {
  const [categories, featured, trending, offers] = await Promise.all([
    API.getCategories(),
    API.getProducts({ featured: true, limit: 10 }),
    API.getProducts({ trending: true, limit: 10 }),
    API.getProducts({ offers: true, limit: 10 }),
  ]);
  return {
    categories: categories.categories,
    featured: featured.products,
    trending: trending.products,
    offers: offers.products,
  };
}

export default function HomeScreen({ navigation }) {
  const colors = useColors();
  const { user } = useAuth();
  const { width } = useWindowDimensions();
  const { data, loading, error, reload } = useAsync(loadHome);
  const [refreshing, setRefreshing] = useState(false);

  // Card is a bit less than half the screen so the next card "peeks" in (shows it can scroll)
  const cardWidth = Math.min(200, width * 0.42);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  }, [reload]);

  const openShop = (params = {}) => navigation.navigate('Shop', params);

  const renderSlider = (items) => {
    if (loading && !data) {
      return (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-3 px-5 pb-2">
          {[1, 2, 3].map((k) => (
            <ProductCardSkeleton key={k} width={cardWidth} />
          ))}
        </ScrollView>
      );
    }
    return (
      <FlatList
        horizontal
        data={items}
        keyExtractor={(p) => p._id}
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="gap-3 px-5 pb-2"
        renderItem={({ item }) => <ProductCard product={item} width={cardWidth} />}
      />
    );
  };

  if (error && !data) {
    return (
      <SafeAreaView className="flex-1 bg-surface">
        <ErrorState message={error.message} onRetry={reload} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand} />}
        contentContainerClassName="pb-8"
      >
        {/* Header */}
        <View className="flex-row items-center justify-between px-5 pb-4 pt-2">
          <View>
            <Text className="text-sm text-ink-muted">Hello, {user?.name?.split(' ')[0]} 👋</Text>
            <Text className="text-2xl font-extrabold text-ink">Discover great deals</Text>
          </View>
          <Pressable onPress={() => navigation.navigate('Cart')} className="h-11 w-11 items-center justify-center rounded-full bg-card">
            <Ionicons name="bag-outline" size={22} color={colors.ink} />
          </Pressable>
        </View>

        {/* Search shortcut → opens Shop tab with keyboard focused */}
        <Pressable
          onPress={() => openShop({ focusSearch: true })}
          className="mx-5 mb-5 h-12 flex-row items-center rounded-2xl border border-line bg-card px-4"
        >
          <Ionicons name="search-outline" size={20} color={colors.inkMuted} />
          <Text className="ml-3 text-ink-muted">Search products, brands...</Text>
        </Pressable>

        <HeroBanner onPress={openShop} />

        {/* Categories */}
        <SectionHeader title="Categories" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-4 px-5 pb-6">
          {(data?.categories || []).map((c) => (
            <PressableScale key={c} onPress={() => openShop({ category: c })} scaleTo={0.9} hoverScale={1.08}>
              <View className="items-center">
                <View className="mb-2 h-16 w-16 items-center justify-center rounded-2xl bg-brand-light">
                  <Ionicons name={categoryIcon(c)} size={26} color={colors.brand} />
                </View>
                <Text className="text-xs font-medium text-ink-soft">{c}</Text>
              </View>
            </PressableScale>
          ))}
        </ScrollView>

        <SectionHeader title="Featured" subtitle="Handpicked for you" onSeeAll={() => openShop({ featured: true })} />
        {renderSlider(data?.featured)}

        <View className="h-6" />
        <SectionHeader title="Trending now" subtitle="What everyone is buying" onSeeAll={() => openShop({ trending: true })} />
        {renderSlider(data?.trending)}

        <View className="h-6" />
        <SectionHeader title="Special offers" subtitle="Biggest discounts today" onSeeAll={() => openShop({ offers: true })} />
        {renderSlider(data?.offers)}
      </ScrollView>
    </SafeAreaView>
  );
}
