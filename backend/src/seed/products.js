// Sample catalogue. Images: picsum.photos seeded URLs (stable, free, no hosting needed).
const img = (seed) => [1, 2, 3].map((n) => `https://picsum.photos/seed/${seed}-${n}/600/600`);

module.exports = [
  { name: 'Wireless Noise-Cancelling Headphones', brand: 'SoundMax', category: 'Electronics', price: 4999, originalPrice: 7999, rating: 4.6, numReviews: 312, stock: 25, isFeatured: true, isTrending: true, description: 'Over-ear Bluetooth headphones with active noise cancellation and 30-hour battery life.' },
  { name: 'Smart Watch Series 5', brand: 'Pulse', category: 'Electronics', price: 3499, originalPrice: 4999, rating: 4.3, numReviews: 210, stock: 40, isFeatured: true, description: 'Heart-rate, SpO2, sleep tracking and 100+ workout modes. 7-day battery.' },
  { name: 'Portable Bluetooth Speaker', brand: 'SoundMax', category: 'Electronics', price: 1799, rating: 4.4, numReviews: 158, stock: 60, isTrending: true, description: 'Waterproof IPX7 speaker with deep bass and 12-hour playtime.' },
  { name: 'True Wireless Earbuds', brand: 'Pulse', category: 'Electronics', price: 1299, originalPrice: 2499, rating: 4.1, numReviews: 540, stock: 100, isTrending: true, description: 'Low-latency earbuds with touch controls and a pocket-sized charging case.' },
  { name: 'Classic Denim Jacket', brand: 'UrbanWear', category: 'Fashion', price: 2199, originalPrice: 2999, rating: 4.5, numReviews: 89, stock: 30, isFeatured: true, description: 'Timeless washed-blue denim jacket with a relaxed fit.' },
  { name: 'Running Sneakers', brand: 'Stride', category: 'Fashion', price: 2799, rating: 4.7, numReviews: 402, stock: 45, isTrending: true, description: 'Lightweight breathable mesh sneakers with cushioned sole.' },
  { name: 'Cotton Crew T-Shirt (Pack of 3)', brand: 'UrbanWear', category: 'Fashion', price: 899, originalPrice: 1299, rating: 4.2, numReviews: 230, stock: 120, description: '100% cotton everyday tees in black, white and grey.' },
  { name: 'Leather Wallet', brand: 'Craft & Co', category: 'Fashion', price: 699, rating: 4.4, numReviews: 77, stock: 80, description: 'Slim genuine-leather bifold wallet with RFID protection.' },
  { name: 'Ceramic Coffee Mug Set', brand: 'HomeNest', category: 'Home', price: 599, originalPrice: 899, rating: 4.3, numReviews: 64, stock: 70, isFeatured: true, description: 'Set of 4 handcrafted 350ml ceramic mugs.' },
  { name: 'Scented Soy Candle', brand: 'HomeNest', category: 'Home', price: 449, rating: 4.6, numReviews: 120, stock: 90, isTrending: true, description: 'Lavender and vanilla soy-wax candle, 40-hour burn time.' },
  { name: 'Minimal Table Lamp', brand: 'Lumo', category: 'Home', price: 1599, originalPrice: 2199, rating: 4.5, numReviews: 51, stock: 20, description: 'Warm-light LED desk lamp with a touch dimmer.' },
  { name: 'Vitamin C Face Serum', brand: 'Glow', category: 'Beauty', price: 549, originalPrice: 799, rating: 4.4, numReviews: 680, stock: 150, isFeatured: true, isTrending: true, description: 'Brightening serum with 10% vitamin C and hyaluronic acid.' },
  { name: 'Matte Lipstick Trio', brand: 'Glow', category: 'Beauty', price: 799, rating: 4.2, numReviews: 145, stock: 75, description: 'Long-lasting matte lipsticks in three everyday shades.' },
  { name: 'Yoga Mat 6mm', brand: 'FitCore', category: 'Sports', price: 899, originalPrice: 1199, rating: 4.5, numReviews: 260, stock: 55, isFeatured: true, description: 'Non-slip, extra-thick yoga mat with carry strap.' },
  { name: 'Adjustable Dumbbells (10kg pair)', brand: 'FitCore', category: 'Sports', price: 2499, rating: 4.3, numReviews: 98, stock: 15, isTrending: true, description: 'Space-saving adjustable dumbbells for home workouts.' },
  { name: 'Insulated Water Bottle', brand: 'Hydra', category: 'Sports', price: 649, rating: 4.6, numReviews: 330, stock: 200, description: 'Stainless steel bottle, keeps drinks cold for 24h or hot for 12h.' },
].map((p, i) => ({ ...p, images: img(`shop${i + 1}`) }));
