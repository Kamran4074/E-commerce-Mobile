import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Image, Platform, Pressable, RefreshControl, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Button from '../../components/Button';
import { ErrorState } from '../../components/StateViews';
import { useColors } from '../../context/ThemeContext';
import * as API from '../../services/endpoints';
import { formatPrice } from '../../utils/format';
import { showError, showSuccess } from '../../utils/toast';

export default function AdminProductsScreen({ navigation }) {
  const colors = useColors();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const res = await API.getProducts({ limit: 100, sort: 'newest' });
      setProducts(res.products);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const doDelete = async (product) => {
    try {
      await API.deleteProduct(product._id);
      showSuccess('Product deleted');
      load();
    } catch (err) {
      showError('Delete failed', err.message);
    }
  };

  const confirmDelete = (product) => {
    if (Platform.OS === 'web') return doDelete(product);
    Alert.alert('Delete product', `Delete "${product.name}"? This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => doDelete(product) },
    ]);
  };

  if (loading) return <ActivityIndicator className="mt-20" color={colors.brand} />;
  if (error) return <ErrorState message={error.message} onRetry={load} />;

  return (
    <FlatList
      className="flex-1 bg-surface"
      data={products}
      keyExtractor={(p) => p._id}
      contentContainerClassName="p-5 pb-10"
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={async () => {
            setRefreshing(true);
            await load();
            setRefreshing(false);
          }}
          tintColor={colors.brand}
        />
      }
      ListHeaderComponent={
        <View className="mb-4">
          <Button title="Add Product" icon="add-circle-outline" onPress={() => navigation.navigate('ProductForm')} />
        </View>
      }
      renderItem={({ item }) => (
        <View className="mb-3 flex-row items-center rounded-2xl bg-card p-3">
          <Image source={{ uri: item.images?.[0] }} className="h-16 w-16 rounded-xl bg-muted" />
          <View className="ml-3 flex-1">
            <Text className="text-sm font-semibold text-ink" numberOfLines={1}>
              {item.name}
            </Text>
            <Text className="text-xs text-ink-muted">
              {item.category} · {formatPrice(item.price)}
            </Text>
            <Text className={`text-xs font-medium ${item.stock < 5 ? 'text-red-500' : 'text-green-600'}`}>Stock: {item.stock}</Text>
          </View>
          <Pressable onPress={() => navigation.navigate('ProductForm', { product: item })} hitSlop={8} className="p-2">
            <Ionicons name="create-outline" size={22} color={colors.brand} />
          </Pressable>
          <Pressable onPress={() => confirmDelete(item)} hitSlop={8} className="p-2">
            <Ionicons name="trash-outline" size={22} color={colors.danger} />
          </Pressable>
        </View>
      )}
    />
  );
}
