import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '../context/ThemeContext';

// Shared shell for Login / Signup / Forgot password: header + keyboard-safe scroll area
export default function AuthLayout({ title, subtitle, children }) {
  const colors = useColors();
  return (
    <SafeAreaView className="flex-1 bg-surface" edges={['bottom']}>
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerClassName="flex-grow px-6 pb-8 pt-6" keyboardShouldPersistTaps="handled">
          <View className="mb-6 h-14 w-14 items-center justify-center rounded-2xl bg-brand-light">
            <Ionicons name="bag-handle" size={28} color={colors.brand} />
          </View>
          <Text className="text-3xl font-extrabold text-ink">{title}</Text>
          <Text className="mb-8 mt-2 text-base text-ink-muted">{subtitle}</Text>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
