import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '../context/ThemeContext';

// Text field with label, left icon, error message and optional show/hide for passwords
export default function Input({ label, icon, error, secure, className = '', ...props }) {
  const colors = useColors();
  const [hidden, setHidden] = useState(!!secure);
  const [focused, setFocused] = useState(false);

  const border = error ? 'border-red-400' : focused ? 'border-brand' : 'border-line';

  return (
    <View className={`mb-4 ${className}`}>
      {label && <Text className="mb-1.5 text-sm font-medium text-ink-soft">{label}</Text>}
      <View className={`h-14 flex-row items-center rounded-2xl border bg-card px-4 ${border}`}>
        {icon && <Ionicons name={icon} size={20} color={focused ? colors.brand : colors.inkMuted} />}
        <TextInput
          className="ml-3 flex-1 text-base text-ink"
          placeholderTextColor={colors.inkMuted}
          secureTextEntry={hidden}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          autoCapitalize="none"
          {...props}
        />
        {secure && (
          <Pressable onPress={() => setHidden((h) => !h)} hitSlop={10}>
            <Ionicons name={hidden ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.inkMuted} />
          </Pressable>
        )}
      </View>
      {error && <Text className="mt-1 text-xs text-red-500">{error}</Text>}
    </View>
  );
}
