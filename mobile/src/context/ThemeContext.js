import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { vars } from 'nativewind';
import { getColors, getCssVars } from '../utils/theme';

const STORAGE_KEY = 'theme_preference';
const ThemeContext = createContext(null);

// preference: 'system' (follow the phone) | 'light' | 'dark', saved on the device.
// The root View sets CSS variables, so every className color (bg-card, text-ink...) switches at once.
export function ThemeProvider({ children }) {
  const systemScheme = useColorScheme();
  const [preference, setPreferenceState] = useState('system');

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((saved) => {
      if (saved === 'light' || saved === 'dark' || saved === 'system') setPreferenceState(saved);
    });
  }, []);

  const setPreference = (value) => {
    setPreferenceState(value);
    AsyncStorage.setItem(STORAGE_KEY, value).catch(() => {});
  };

  const scheme = preference === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : preference;

  const value = useMemo(
    () => ({ scheme, isDark: scheme === 'dark', preference, setPreference, colors: getColors(scheme) }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [scheme, preference]
  );
  const cssVars = useMemo(() => vars(getCssVars(scheme)), [scheme]);

  return (
    <ThemeContext.Provider value={value}>
      <View style={[{ flex: 1 }, cssVars]}>{children}</View>
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
export const useColors = () => useContext(ThemeContext).colors;
