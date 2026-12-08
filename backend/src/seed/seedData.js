const crypto = require('crypto');
const Product = require('../models/Product');
const User = require('../models/User');
const Cart = require('../models/Cart');
const Order = require('../models/Order');
const Review = require('../models/Review');
const RefreshToken = require('../models/RefreshToken');
const products = require('./products');
const { isDev } = require('../utils/env');
const { updateProductRating } = require('../controllers/reviewController');

// Development login accounts. To add one, add a line here and restart the backend.
// Add role: 'admin' to make it an admin (leave it out for a normal customer).
const DEMO_USERS = [
  { name: 'Demo User', email: 'demo@shop.com', password: '123456' },
];
const ADMIN_EMAIL = 'admin@shop.com';

// Fake customers who wrote the sample reviews (random passwords: nobody logs in as them)
const REVIEWERS = ['Aarav Sharma', 'Priya Patel', 'Rohan Mehta', 'Sneha Iyer'];
const COMMENTS = {
  5: ['Absolutely love it, worth every rupee!', 'Excellent quality, exceeded my expectations.', 'Perfect! Would buy again.'],
  4: ['Very good product, fast delivery.', 'Good value for money.', 'Nice quality, minor packaging issue.'],
  3: ['It is okay for the price.', 'Average, does the job.'],
};

// Admin account. In development: admin@shop.com / admin123.
// On a real server it's only created when ADMIN_PASSWORD is set (no known default password).
async function ensureAdmin() {
  const password = process.env.ADMIN_PASSWORD || (isDev() ? 'admin123' : null);
  if (!password || (await User.exists({ email: ADMIN_EMAIL }))) return;
  await User.create({ name: 'Store Admin', email: ADMIN_EMAIL, password, role: 'admin' });
  console.log(`Created admin account (${ADMIN_EMAIL})`);
}

// Demo accounts (development only, known passwords). Each one is created on start if missing,
// so a half-finished seed (e.g. one that ran during a server restart) can't lock you out.
async function ensureDemoUsers() {
  if (!isDev()) return;
  for (const account of DEMO_USERS) {
    if (await User.exists({ email: account.email })) continue;
    await User.create(account); // User.create, so the password is hashed
    console.log(`Created demo account (${account.email})`);
  }
}

async function seedReviews(insertedProducts) {
  // User.create (not insertMany) so passwords go through the bcrypt hook
  const reviewers = await Promise.all(
    REVIEWERS.map((name, i) =>
      User.create({ name, email: `reviewer${i + 1}@example.com`, password: crypto.randomBytes(16).toString('hex') })
    )
  );

  // 2-4 reviews per product, ratings close to the product's listed rating (deterministic)
  const reviews = [];
  insertedProducts.forEach((product, pi) => {
    const target = products[pi].rating || 4.3;
    const count = 2 + (pi % 3);
    for (let r = 0; r < count; r++) {
      const rating = Math.max(3, Math.min(5, Math.round(target + (r % 2 === 0 ? 0.4 : -0.6))));
      const pool = COMMENTS[rating];
      reviews.push({
        product: product._id,
        user: reviewers[(pi + r) % reviewers.length]._id,
        name: reviewers[(pi + r) % reviewers.length].name,
        rating,
        comment: pool[(pi + r) % pool.length],
      });
    }
  });
  await Review.insertMany(reviews);
  await Promise.all(insertedProducts.map((p) => updateProductRating(p._id)));
  return reviews.length;
}

// Wipes catalogue, carts, orders and reviews, then inserts the sample data
async function resetAndSeed() {
  await Promise.all([
    Product.deleteMany({}),
    Cart.deleteMany({}),
    Order.deleteMany({}),
    Review.deleteMany({}),
    User.deleteMany({
      email: { $in: [...DEMO_USERS.map((u) => u.email), ...REVIEWERS.map((_, i) => `reviewer${i + 1}@example.com`)] },
    }),
  ]);
  const inserted = await Product.insertMany(products.map(({ rating, numReviews, ...p }) => p)); // ratings come from reviews
  const reviewCount = await seedReviews(inserted);
  const demos = await Promise.all(DEMO_USERS.map((account) => User.create(account)));
  await RefreshToken.deleteMany({ user: { $in: demos.map((u) => u._id) } });
  await ensureAdmin();
  const logins = DEMO_USERS.map((u) => `${u.email} / ${u.password}`).join(', ');
  console.log(`Seeded ${inserted.length} products, ${reviewCount} reviews and demo users (${logins})`);
}

// On server start: seed an empty database; always make sure the admin exists
async function seedIfEmpty() {
  // Exact count. estimatedDocumentCount() can wrongly return 0 after an unclean
  // shutdown (e.g. nodemon restart on Windows), which would wipe carts and orders.
  if ((await Product.countDocuments()) === 0) {
    console.log('Database is empty, adding sample data...');
    await resetAndSeed();
  }
  await ensureAdmin();
  await ensureDemoUsers();
}

module.exports = { resetAndSeed, seedIfEmpty };
