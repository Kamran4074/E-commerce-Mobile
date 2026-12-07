import { ActivityIndicator, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import PressableScale from './PressableScale';
import { useColors } from '../context/ThemeContext';

const variants = (colors) => ({
  primary: { box: 'bg-brand', text: 'text-white', icon: colors.white },
  outline: { box: 'bg-card border border-line', text: 'text-ink', icon: colors.ink },
  danger: { box: 'bg-red-500/10 border border-red-500/20', text: 'text-red-500', icon: colors.danger },
});

export default function Button({ title, onPress, loading, disabled, variant = 'primary', icon, className = '' }) {
  const colors = useColors();
  const v = variants(colors)[variant];
  const isDisabled = disabled || loading;

  return (
    <PressableScale onPress={onPress} disabled={isDisabled}>
      <View
        className={`h-14 flex-row items-center justify-center rounded-2xl px-5 ${v.box} ${className}`}
        style={{ opacity: isDisabled ? 0.6 : 1 }}
      >
        {loading ? (
          <ActivityIndicator color={v.icon} />
        ) : (
          <>
            {icon && <Ionicons name={icon} size={20} color={v.icon} style={{ marginRight: 8 }} />}
            <Text className={`text-base font-semibold ${v.text}`}>{title}</Text>
          </>
        )}
      </View>
    </PressableScale>
  );
}
