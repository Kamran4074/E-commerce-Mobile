import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Button from '../../components/Button';
import Chip from '../../components/Chip';
import { ErrorState } from '../../components/StateViews';
import { useColors } from '../../context/ThemeContext';
import * as API from '../../services/endpoints';
import { formatDate, formatPrice, shortId } from '../../utils/format';
import { showError, showSuccess } from '../../utils/toast';

const STATUSES = ['PLACED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
const STATUS_STYLE = {
  PLACED: 'bg-blue-500/15 text-blue-500',
  SHIPPED: 'bg-amber-500/15 text-amber-500',
  DELIVERED: 'bg-green-500/15 text-green-500',
  CANCELLED: 'bg-red-500/15 text-red-500',
};

export default function AdminDashboardScreen({ navigation }) {
  const colors = useColors();
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState(''); // '' = all statuses
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const [s, o] = await Promise.all([API.getAdminStats(), API.getAdminOrders(filter)]);
      setStats(s.stats);
      setOrders(o.orders);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const changeStatus = async (order, status) => {
    setUpdatingId(order._id);
    try {
      await API.updateOrderStatus(order._id, status);
      showSuccess(`Order ${shortId(order._id)} → ${status}`, 'The customer gets a notification');
      await load();
    } catch (err) {
      showError('Update failed', err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) return <ActivityIndicator className="mt-20" color={colors.brand} />;
  if (error && !stats) return <ErrorState message={error.message} onRetry={load} />;

  const tiles = [
    { icon: 'cash-outline', label: 'Revenue', value: formatPrice(stats.revenue) },
    { icon: 'receipt-outline', label: 'Orders', value: stats.orders },
    { icon: 'people-outline', label: 'Customers', value: stats.users },
    { icon: 'cube-outline', label: 'Products', value: stats.products },
    { icon: 'alert-circle-outline', label: 'Low stock (<5)', value: stats.lowStock },
    { icon: 'time-outline', label: 'To ship', value: stats.ordersByStatus.PLACED },
  ];

  const header = (
    <View>
      <View className="mb-4 flex-row flex-wrap justify-between">
        {tiles.map((t) => (
          <View key={t.label} className="mb-3 w-[48%] rounded-2xl bg-card p-4">
            <Ionicons name={t.icon} size={20} color={colors.brand} />
            <Text className="mt-2 text-xl font-extrabold text-ink">{t.value}</Text>
            <Text className="text-xs text-ink-muted">{t.label}</Text>
          </View>
        ))}
      </View>

      <Button title="Manage Products" icon="pricetags-outline" variant="outline" onPress={() => navigation.navigate('AdminProducts')} />

      <Text className="mb-3 mt-6 text-lg font-bold text-ink">Orders</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-3">
        <Chip label="All" active={!filter} onPress={() => setFilter('')} />
        {STATUSES.map((s) => (
          <Chip key={s} label={s} active={filter === s} onPress={() => setFilter(s)} />
        ))}
      </ScrollView>
    </View>
  );

  return (
    <FlatList
      className="flex-1 bg-surface"
      data={orders}
      keyExtractor={(o) => o._id}
      contentContainerClassName="p-5 pb-10"
      ListHeaderComponent={header}
      ListEmptyComponent={<Text className="py-6 text-center text-ink-muted">No orders here.</Text>}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand} />}
      renderItem={({ item: order }) => (
        <View className="mb-3 rounded-2xl bg-card p-4" style={{ opacity: updatingId === order._id ? 0.5 : 1 }}>
          <View className="mb-1 flex-row items-center justify-between">
            <Text className="text-sm font-bold text-ink">Order {shortId(order._id)}</Text>
            <Text className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${STATUS_STYLE[order.status]}`}>{order.status}</Text>
          </View>
          <Text className="text-xs text-ink-muted">
            {order.user?.name || 'Deleted user'} · {formatDate(order.createdAt)} · {order.items.length} items
          </Text>
          <Text className="mt-1 text-base font-bold text-ink">{formatPrice(order.totalAmount)}</Text>

          {order.status !== 'CANCELLED' && (
            <View className="mt-3 flex-row flex-wrap gap-2">
              {STATUSES.filter((s) => s !== order.status).map((s) => (
                <Pressable
                  key={s}
                  disabled={!!updatingId}
                  onPress={() => changeStatus(order, s)}
                  className="rounded-full border border-line px-3 py-1.5"
                >
                  <Text className={`text-xs font-semibold ${s === 'CANCELLED' ? 'text-red-500' : 'text-ink-soft'}`}>Mark {s}</Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      )}
    />
  );
}
