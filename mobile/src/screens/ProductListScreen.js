import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Chip from '../components/Chip';
import ProductCard from '../components/ProductCard';
import FilterSheet, { PRICE_RANGES } from '../components/FilterSheet';
import { ProductCardSkeleton } from '../components/Skeleton';
import { EmptyState, ErrorState } from '../components/StateViews';
import useDebounce from '../hooks/useDebounce';
import * as API from '../services/endpoints';
import { useColors } from '../context/ThemeContext';

const PAGE_SIZE = 20;
const GAP = 12;
const QUICK_FILTERS = { featured: 'Featured', trending: 'Trending', offers: 'On offer' };

export default function ProductListScreen({ route }) {
  const colors = useColors();
  const { width } = useWindowDimensions();
  const searchRef = useRef(null);
  const requestId = useRef(0);

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [quickFilter, setQuickFilter] = useState(null); // 'featured' | 'trending' | 'offers' (from Home "See all")
  const [sort, setSort] = useState('newest');
  const [priceIndex, setPriceIndex] = useState(0);
  const [layout, setLayout] = useState('grid');
  const [sheetOpen, setSheetOpen] = useState(false);

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);

  const debouncedQuery = useDebounce(query.trim());

  // Responsive grid: 3 columns on tablets, 2 on phones
  const columns = width >= 700 ? 3 : 2;
  const cardWidth = (width - 40 - GAP * (columns - 1)) / columns;

  // Apply filters passed from the Home screen (category tap, "See all", banners, search)
  useEffect(() => {
    const p = route.params || {};
    if (p.category !== undefined || p.featured || p.trending || p.offers) {
      setCategory(p.category || '');
      setQuickFilter(Object.keys(QUICK_FILTERS).find((k) => p[k]) || null);
      setQuery('');
    }
    if (p.focusSearch) setTimeout(() => searchRef.current?.focus(), 300);
  }, [route.params]);

  useEffect(() => {
    API.getCategories()
      .then((res) => setCategories(res.categories))
      .catch(() => {});
  }, []);

  const fetchPage = useCallback(
    async (pageToLoad) => {
      const id = ++requestId.current; // ignore responses from outdated requests
      const { minPrice, maxPrice } = PRICE_RANGES[priceIndex];
      const params = { page: pageToLoad, limit: PAGE_SIZE, sort, minPrice, maxPrice };
      if (debouncedQuery) params.q = debouncedQuery;
      if (category) params.category = category;
      if (quickFilter) params[quickFilter] = true;

      pageToLoad === 1 ? setLoading(true) : setLoadingMore(true);
      setError(null);
      try {
        const res = await API.getProducts(params);
        if (id !== requestId.current) return;
        setProducts((prev) => (pageToLoad === 1 ? res.products : [...prev, ...res.products]));
        setPage(res.page);
        setPages(res.pages);
        setTotal(res.total);
      } catch (err) {
        if (id === requestId.current) setError(err);
      } finally {
        if (id === requestId.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [debouncedQuery, category, quickFilter, sort, priceIndex]
  );

  useEffect(() => {
    fetchPage(1);
  }, [fetchPage]);

  const loadMore = () => {
    if (!loading && !loadingMore && page < pages) fetchPage(page + 1);
  };

  const filtersActive = sort !== 'newest' || priceIndex !== 0;

  const renderBody = () => {
    if (loading) {
      return (
        <View className="flex-row flex-wrap px-5" style={{ gap: GAP }}>
          {Array.from({ length: columns * 2 }).map((_, i) => (
            <ProductCardSkeleton key={i} width={cardWidth} />
          ))}
        </View>
      );
    }
    if (error) return <ErrorState message={error.message} onRetry={() => fetchPage(1)} />;
    if (!products.length) {
      return <EmptyState icon="search-outline" title="No products found" message="Try a different search or remove some filters." />;
    }

    const isGrid = layout === 'grid';
    return (
      <FlatList
        key={isGrid ? `grid-${columns}` : 'list'} // numColumns can't change on the fly
        data={products}
        keyExtractor={(p) => p._id}
        numColumns={isGrid ? columns : 1}
        columnWrapperStyle={isGrid ? { gap: GAP } : undefined}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24, gap: isGrid ? GAP : 0 }}
        renderItem={({ item }) => <ProductCard product={item} width={cardWidth} layout={layout} />}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        keyboardDismissMode="on-drag"
        ListFooterComponent={loadingMore ? <ActivityIndicator className="my-4" color={colors.brand} /> : null}
      />
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={['top']}>
      <View className="px-5 pb-3 pt-2">
        <Text className="mb-4 text-2xl font-extrabold text-ink">Shop</Text>

        <View className="flex-row items-center gap-3">
          <View className="h-12 flex-1 flex-row items-center rounded-2xl border border-line bg-card px-4">
            <Ionicons name="search-outline" size={20} color={colors.inkMuted} />
            <TextInput
              ref={searchRef}
              value={query}
              onChangeText={setQuery}
              placeholder="Search products, brands..."
              placeholderTextColor={colors.inkMuted}
              className="ml-3 flex-1 text-base text-ink"
              returnKeyType="search"
              autoCorrect={false}
            />
            {query.length > 0 && (
              <Pressable onPress={() => setQuery('')} hitSlop={10}>
                <Ionicons name="close-circle" size={18} color={colors.inkMuted} />
              </Pressable>
            )}
          </View>
          <Pressable
            onPress={() => setSheetOpen(true)}
            className={`h-12 w-12 items-center justify-center rounded-2xl ${filtersActive ? 'bg-brand' : 'border border-line bg-card'}`}
          >
            <Ionicons name="options-outline" size={22} color={filtersActive ? colors.white : colors.ink} />
          </Pressable>
        </View>
      </View>

      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="px-5 pb-3">
          <Chip label="All" active={!category} onPress={() => setCategory('')} />
          {categories.map((c) => (
            <Chip key={c} label={c} active={category === c} onPress={() => setCategory(c)} />
          ))}
        </ScrollView>
      </View>

      <View className="flex-row items-center justify-between px-5 pb-3">
        <View className="flex-row items-center">
          <Text className="text-sm text-ink-muted">{loading ? 'Loading…' : `${total} products`}</Text>
          {quickFilter && (
            <Pressable onPress={() => setQuickFilter(null)} className="ml-2 flex-row items-center rounded-full bg-brand-light px-3 py-1">
              <Text className="mr-1 text-xs font-semibold text-brand">{QUICK_FILTERS[quickFilter]}</Text>
              <Ionicons name="close" size={12} color={colors.brand} />
            </Pressable>
          )}
        </View>
        <Pressable onPress={() => setLayout((l) => (l === 'grid' ? 'list' : 'grid'))} hitSlop={10}>
          <Ionicons name={layout === 'grid' ? 'list-outline' : 'grid-outline'} size={22} color={colors.ink} />
        </Pressable>
      </View>

      <View className="flex-1">{renderBody()}</View>

      <FilterSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        sort={sort}
        priceIndex={priceIndex}
        onApply={(s, p) => {
          setSort(s);
          setPriceIndex(p);
          setSheetOpen(false);
        }}
      />
    </SafeAreaView>
  );
}
