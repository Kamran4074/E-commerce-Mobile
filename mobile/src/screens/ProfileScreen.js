import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Platform, RefreshControl, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Button from '../components/Button';
import Chip from '../components/Chip';
import { EmptyState, ErrorState } from '../components/StateViews';
import { useAuth } from '../context/AuthContext';
import * as API from '../services/endpoints';
import { formatDate, formatPrice, shortId } from '../utils/format';
import { shadow } from '../utils/theme';
import { useColors, useTheme } from '../context/ThemeContext';

const STATUS_STYLE = {
  PLACED: 'bg-blue-500/15 text-blue-500',
  SHIPPED: 'bg-amber-500/15 text-amber-500',
  DELIVERED: 'bg-green-500/15 text-green-500',
  CANCELLED: 'bg-red-500/15 text-red-500',
};

const THEME_OPTIONS = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

export default function ProfileScreen({ navigation }) {
  const colors = useColors();
  const { user, logout } = useAuth();
  const { preference, setPreference } = useTheme();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const loadOrders = useCallback(async () => {
    try {
      setError(null);
      const res = await API.getOrders();
      setOrders(res.orders);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Reload when the tab is opened, so a just-placed order shows up
  useFocusEffect(
    useCallback(() => {
      loadOrders();
    }, [loadOrders])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadOrders();
    setRefreshing(false);
  };

  const confirmLogout = () => {
    if (Platform.OS === 'web') return logout(); // Alert buttons are not supported on web
    Alert.alert('Log out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: logout },
    ]);
  };

  const header = (
    <View>
      <Text className="mb-5 pt-2 text-2xl font-extrabold text-ink">Profile</Text>

      <View style={shadow} className="mb-6 flex-row items-center rounded-3xl bg-card p-5">
        <View className="h-16 w-16 items-center justify-center rounded-full bg-brand">
          <Text className="text-2xl font-bold text-white">{user?.name?.[0]?.toUpperCase()}</Text>
        </View>
        <View className="ml-4 flex-1">
          <Text className="text-lg font-bold text-ink">{user?.name}</Text>
          <Text className="text-sm text-ink-muted">{user?.email}</Text>
          {user?.createdAt && <Text className="mt-1 text-xs text-ink-muted">Member since {formatDate(user.createdAt)}</Text>}
        </View>
      </View>

      <View className="mb-6 flex-row gap-3">
        <Stat icon="receipt-outline" label="Orders" value={orders.length} />
        <Stat icon="wallet-outline" label="Total spent" value={formatPrice(orders.reduce((s, o) => s + o.totalAmount, 0))} />
      </View>

      {user?.role === 'admin' && (
        <View className="mb-6">
          <Button title="Admin Dashboard" icon="speedometer-outline" onPress={() => navigation.navigate('AdminDashboard')} />
        </View>
      )}

      <View className="mb-6 rounded-2xl bg-card p-4">
        <View className="mb-3 flex-row items-center">
          <Ionicons name="contrast-outline" size={20} color={colors.brand} />
          <Text className="ml-2 text-base font-semibold text-ink">Appearance</Text>
        </View>
        <View className="flex-row">
          {THEME_OPTIONS.map((o) => (
            <Chip key={o.value} label={o.label} active={preference === o.value} onPress={() => setPreference(o.value)} />
          ))}
        </View>
      </View>

      <Text className="mb-3 text-lg font-bold text-ink">Order history</Text>
    </View>
  );

  const renderEmpty = () => {
    if (loading) return <ActivityIndicator className="my-10" color={colors.brand} />;
    if (error) return <ErrorState message={error.message} onRetry={loadOrders} />;
    return <EmptyState icon="receipt-outline" title="No orders yet" message="Your orders will appear here." />;
  };

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={['top']}>
      <FlatList
        data={loading || error ? [] : orders}
        keyExtractor={(o) => o._id}
        contentContainerClassName="px-5 pb-8"
        ListHeaderComponent={header}
        ListEmptyComponent={renderEmpty}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand} />}
        renderItem={({ item: order }) => (
          <View className="mb-3 rounded-2xl bg-card p-4">
            <View className="mb-2 flex-row items-center justify-between">
              <Text className="text-sm font-bold text-ink">Order {shortId(order._id)}</Text>
              <Text className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${STATUS_STYLE[order.status]}`}>{order.status}</Text>
            </View>
            <Text className="mb-2 text-xs text-ink-muted">
              {formatDate(order.createdAt)} · {order.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Card'}
            </Text>
            {order.items.map((i) => (
              <Text key={i.product} className="text-sm text-ink-soft" numberOfLines={1}>
                {i.quantity} × {i.name}
              </Text>
            ))}
            <View className="mt-3 flex-row justify-between border-t border-line pt-3">
              <Text className="text-sm text-ink-muted">Total</Text>
              <Text className="text-base font-bold text-ink">{formatPrice(order.totalAmount)}</Text>
            </View>
          </View>
        )}
        ListFooterComponent={<Button title="Log Out" variant="danger" icon="log-out-outline" onPress={confirmLogout} className="mt-4" />}
      />
    </SafeAreaView>
  );
}

function Stat({ icon, label, value }) {
  const colors = useColors();
  return (
    <View className="flex-1 rounded-2xl bg-card p-4">
      <Ionicons name={icon} size={20} color={colors.brand} />
      <Text className="mt-2 text-lg font-bold text-ink">{value}</Text>
      <Text className="text-xs text-ink-muted">{label}</Text>
    </View>
  );
}
