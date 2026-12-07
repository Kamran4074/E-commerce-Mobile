// Light and dark palettes. Each color exists twice:
//  - as "R G B" for the NativeWind CSS variables (used by classes like bg-card, text-ink)
//  - as hex for JS props (icon colors, navigation theme, ActivityIndicator...)
// Tailwind maps the class names to these variables in tailwind.config.js.

const palettes = {
  light: {
    brand: '#4F46E5',
    brandLight: '#EEF2FF',
    surface: '#F8FAFC',
    card: '#FFFFFF',
    ink: '#0F172A',
    inkSoft: '#475569',
    inkMuted: '#94A3B8',
    line: '#E2E8F0',
    muted: '#F1F5F9',
  },
  dark: {
    brand: '#6366F1',
    brandLight: '#1E1B4B',
    surface: '#020617',
    card: '#0F172A',
    ink: '#F1F5F9',
    inkSoft: '#CBD5E1',
    inkMuted: '#64748B',
    line: '#1E293B',
    muted: '#1E293B',
  },
};

// Same in both modes
const fixed = { white: '#FFFFFF', danger: '#EF4444', success: '#16A34A', star: '#F59E0B' };

export const getColors = (scheme) => ({ ...palettes[scheme], ...fixed, border: palettes[scheme].line });

const toRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(' ');

// Values for NativeWind's vars(): { '--color-ink': '15 23 42', ... }
export const getCssVars = (scheme) => {
  const p = palettes[scheme];
  return {
    '--color-brand': toRgb(p.brand),
    '--color-brand-light': toRgb(p.brandLight),
    '--color-surface': toRgb(p.surface),
    '--color-card': toRgb(p.card),
    '--color-ink': toRgb(p.ink),
    '--color-ink-soft': toRgb(p.inkSoft),
    '--color-ink-muted': toRgb(p.inkMuted),
    '--color-line': toRgb(p.line),
    '--color-muted': toRgb(p.muted),
  };
};

export const shadow = {
  shadowColor: '#0F172A',
  shadowOpacity: 0.08,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 4 },
  elevation: 3,
};
