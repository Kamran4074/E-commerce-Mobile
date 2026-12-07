const Product = require('../models/Product');
const httpError = require('../utils/httpError');

const SORTS = {
  price_asc: { price: 1 },
  price_desc: { price: -1 },
  rating: { rating: -1 },
  newest: { createdAt: -1 },
};

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Query values can be arrays (?q=a&q=b); only accept plain strings
const str = (v) => (typeof v === 'string' ? v : undefined);

// GET /api/products
async function getProducts(req, res) {
  const [q, category, minPrice, maxPrice, featured, trending, offers, sort] = [
    'q', 'category', 'minPrice', 'maxPrice', 'featured', 'trending', 'offers', 'sort',
  ].map((k) => str(req.query[k]));
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);

  const filter = {};
  if (q) {
    const rx = new RegExp(escapeRegex(q.slice(0, 100)), 'i'); // cap length
    filter.$or = [{ name: rx }, { brand: rx }, { description: rx }];
  }
  if (category) filter.category = category;
  if (featured === 'true') filter.isFeatured = true;
  if (trending === 'true') filter.isTrending = true;
  if (offers === 'true') filter.$expr = { $gt: ['$originalPrice', '$price'] }; // discounted items
  const min = Number(minPrice);
  const max = Number(maxPrice);
  if (minPrice && Number.isFinite(min)) filter.price = { ...filter.price, $gte: min };
  if (maxPrice && Number.isFinite(max)) filter.price = { ...filter.price, $lte: max };

  const [products, total] = await Promise.all([
    Product.find(filter)
      .sort(SORTS[sort] || { createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Product.countDocuments(filter),
  ]);

  res.json({ success: true, products, total, page, pages: Math.ceil(total / limit) });
}

// GET /api/products/categories
async function getCategories(_req, res) {
  const categories = await Product.distinct('category');
  res.json({ success: true, categories: categories.sort() });
}

// GET /api/products/:id
async function getProductById(req, res) {
  const product = await Product.findById(req.params.id);
  if (!product) throw httpError(404, 'Product not found');

  const related = await Product.find({
    category: product.category,
    _id: { $ne: product._id },
  }).limit(6);

  res.json({ success: true, product, related });
}

module.exports = { getProducts, getCategories, getProductById };
