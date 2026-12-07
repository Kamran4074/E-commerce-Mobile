import { useState } from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import SplashScreen from '../screens/SplashScreen';
import LoginScreen from '../screens/auth/LoginScreen';
import SignupScreen from '../screens/auth/SignupScreen';
import ForgotPasswordScreen from '../screens/auth/ForgotPasswordScreen';
import ProductDetailsScreen from '../screens/ProductDetailsScreen';
import CheckoutScreen from '../screens/CheckoutScreen';
import AdminDashboardScreen from '../screens/admin/AdminDashboardScreen';
import AdminProductsScreen from '../screens/admin/AdminProductsScreen';
import ProductFormScreen from '../screens/admin/ProductFormScreen';
import MainTabs from './MainTabs';
import { useAuth } from '../context/AuthContext';
import { useColors } from '../context/ThemeContext';

const Stack = createNativeStackNavigator();

// Splash → (logged out) Auth stack  |  (logged in) Tabs + Details + Checkout (+ Admin screens for admins)
export default function RootNavigator() {
  const colors = useColors();
  const { user, initializing } = useAuth();
  const [splashDone, setSplashDone] = useState(false);

  const header = (title = '') => ({
    headerShown: true,
    title,
    headerShadowVisible: false,
    headerStyle: { backgroundColor: colors.surface },
    headerTintColor: colors.ink,
    headerTitleStyle: { fontWeight: '700' },
  });

  // Keep the splash up until its animation ends AND the saved login has been checked
  if (!splashDone || initializing) return <SplashScreen onFinish={() => setSplashDone(true)} />;

  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      {user ? (
        <>
          <Stack.Screen name="Main" component={MainTabs} />
          <Stack.Screen name="ProductDetails" component={ProductDetailsScreen} />
          <Stack.Screen name="Checkout" component={CheckoutScreen} options={header('Checkout')} />
          {user.role === 'admin' && (
            <>
              <Stack.Screen name="AdminDashboard" component={AdminDashboardScreen} options={header('Admin Dashboard')} />
              <Stack.Screen name="AdminProducts" component={AdminProductsScreen} options={header('Manage Products')} />
              <Stack.Screen
                name="ProductForm"
                component={ProductFormScreen}
                options={({ route }) => header(route.params?.product ? 'Edit Product' : 'Add Product')}
              />
            </>
          )}
        </>
      ) : (
        <>
          <Stack.Screen name="Login" component={LoginScreen} options={{ animation: 'fade' }} />
          <Stack.Screen name="Signup" component={SignupScreen} options={header()} />
          <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} options={header()} />
        </>
      )}
    </Stack.Navigator>
  );
}
