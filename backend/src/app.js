const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

// Behind a host's proxy (Render, Railway...) this makes rate limiting see the real client IP
app.set('trust proxy', 1);

app.use(helmet()); // security headers, hides "X-Powered-By: Express"
app.use(cors()); // open CORS is fine here: the mobile app is not a browser origin
app.use(express.json({ limit: '10kb' })); // small body limit, our requests are tiny

// Tiny request logger (skip during tests to keep output clean)
if (process.env.NODE_ENV !== 'test') {
  app.use((req, _res, next) => {
    console.log(`${req.method} ${req.originalUrl}`);
    next();
  });
}

app.get('/api/health', (_req, res) => res.json({ success: true, message: 'API is running' }));

app.use('/api', require('./routes/authRoutes'));
app.use('/api/products', require('./routes/productRoutes'));
app.use('/api/cart', require('./routes/cartRoutes'));
app.use('/api', require('./routes/orderRoutes'));
app.use('/api/wishlist', require('./routes/wishlistRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api', require('./routes/pushRoutes'));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
