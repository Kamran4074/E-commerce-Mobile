// Icon for each category from the seed data. Unknown categories fall back to a generic icon.
const ICONS = {
  Electronics: 'headset-outline',
  Fashion: 'shirt-outline',
  Home: 'home-outline',
  Beauty: 'sparkles-outline',
  Sports: 'barbell-outline',
};

export const categoryIcon = (name) => ICONS[name] || 'pricetag-outline';
