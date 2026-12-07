/** @type {import('tailwindcss').Config} */
// Colors point to CSS variables set by ThemeContext (light/dark values in src/utils/theme.js),
// so the same class (e.g. bg-card) is white in light mode and dark slate in dark mode.
const v = (name) => `rgb(var(--color-${name}) / <alpha-value>)`;

module.exports = {
  content: ['./App.js', './src/**/*.{js,jsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: v('brand'), light: v('brand-light'), dark: '#3730A3' },
        ink: { DEFAULT: v('ink'), soft: v('ink-soft'), muted: v('ink-muted') },
        surface: v('surface'),
        card: v('card'),
        line: v('line'),
        muted: v('muted'),
      },
    },
  },
  plugins: [],
};
