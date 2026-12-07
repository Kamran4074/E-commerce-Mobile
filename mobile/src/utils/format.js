export const formatPrice = (value = 0) => `₹${Number(value).toLocaleString('en-IN')}`;

export const discountPercent = (price, originalPrice) =>
  originalPrice > price ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0;

export const formatDate = (iso) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export const shortId = (id = '') => `#${id.slice(-6).toUpperCase()}`;
