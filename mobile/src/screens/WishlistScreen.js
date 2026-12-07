import { useCallback, useState } from 'react';
import { FlatList, RefreshControl, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import ProductCard from '../components/ProductCard';
import { EmptyState } from '../components/StateViews';
import { useWishlist } from '../context/WishlistContext';
import { useColors } from '../context/ThemeContext';

const GAP = 12;

export default function WishlistScreen({ navigation }) {
  const colors = useColors();
  const { width } = useWindowDimensions();
  const { products, refreshWishlist } = useWishlist();
  const [refreshing, setRefreshing] = useState(false);

  const columns = width >= 700 ? 3 : 2;
  const cardWidth = (width - 40 - GAP * (columns - 1)) / columns;

  useFocusEffect(
    useCallback(() => {
      refreshWishlist().catch(() => {});
    }, [refreshWishlist])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshWishlist().catch(() => {});
    setRefreshing(false);
  };

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={['top']}>
      <View className="px-5 pb-4 pt-2">
        <Text className="text-2xl font-extrabold text-ink">Wishlist</Text>
        {products.length > 0 && <Text className="text-sm text-ink-muted">{products.length} saved items</Text>}
      </View>

      {products.length === 0 ? (
        <EmptyState
          icon="heart-outline"
          title="Your wishlist is empty"
          message="Tap the heart on any product to save it for later."
          actionTitle="Browse Products"
          onAction={() => navigation.navigate('Shop')}
        />
      ) : (
        <FlatList
          key={`wish-${columns}`}
          data={products}
          keyExtractor={(p) => p._id}
          numColumns={columns}
          columnWrapperStyle={{ gap: GAP }}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24, gap: GAP }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand} />}
          renderItem={({ item }) => <ProductCard product={item} width={cardWidth} />}
        />
      )}
    </SafeAreaView>
  );
}
