const mongoose = require('mongoose');
const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const Review = require('../models/Review');
const httpError = require('../utils/httpError');
const push = require('../utils/push'); // used as push.sendPush so tests can spy on it

const STATUSES = ['PLACED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
const STATUS_MESSAGES = {
  PLACED: 'Your order has been placed',
  SHIPPED: 'Good news! Your order is on its way 🚚',
  DELIVERED: 'Your order has been delivered 🎉',
  CANCELLED: 'Your order has been cancelled',
};
const PRODUCT_FIELDS = ['name', 'description', 'brand', 'category', 'price', 'originalPrice', 'images', 'stock', 'isFeatured', 'isTrending'];

// GET /api/admin/stats
async function getStats(_req, res) {
  const [users, products, lowStock, orders, revenue, byStatus, recentOrders] = await Promise.all([
    User.countDocuments({ role: { $ne: 'admin' } }), // also counts older users saved before "role" existed
    Product.countDocuments(),
    Product.countDocuments({ stock: { $lt: 5 } }),
    Order.countDocuments(),
    Order.aggregate([{ $match: { status: { $ne: 'CANCELLED' } } }, { $group: { _id: null, total: { $sum: '$totalAmount' } } }]),
    Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Order.find().sort({ createdAt: -1 }).limit(5).populate('user', 'name email'),
  ]);

  const ordersByStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  byStatus.forEach((s) => (ordersByStatus[s._id] = s.count));

  res.json({
    success: true,
    stats: { users, products, lowStock, orders, revenue: revenue[0]?.total || 0, ordersByStatus },
    recentOrders,
  });
}

// GET /api/admin/orders?status=PLACED
async function getAllOrders(req, res) {
  const filter = STATUSES.includes(req.query.status) ? { status: req.query.status } : {};
  const orders = await Order.find(filter).sort({ createdAt: -1 }).limit(100).populate('user', 'name email');
  res.json({ success: true, orders });
}

// PUT /api/admin/orders/:id/status   { status }
async function updateOrderStatus(req, res) {
  const { status } = req.body || {};
  if (!STATUSES.includes(status)) throw httpError(400, `Status must be one of: ${STATUSES.join(', ')}`);
  if (!mongoose.isValidObjectId(req.params.id)) throw httpError(400, 'Invalid order id');

  const order = await Order.findById(req.params.id);
  if (!order) throw httpError(404, 'Order not found');
  if (order.status === 'CANCELLED') throw httpError(400, 'A cancelled order cannot be changed');
  if (order.status === status) throw httpError(400, `Order is already ${status}`);

  // Cancelling puts the items back in stock
  if (status === 'CANCELLED') {
    await Promise.all(order.items.map((i) => Product.updateOne({ _id: i.product }, { $inc: { stock: i.quantity } })));
  }

  order.status = status;
  await order.save();

  // Tell the customer (fire-and-forget: a failed push must not fail the request)
  const customer = await User.findById(order.user).select('+pushToken');
  push.sendPush(customer?.pushToken, `Order #${String(order._id).slice(-6).toUpperCase()}`, STATUS_MESSAGES[status], {
    orderId: String(order._id),
  });

  res.json({ success: true, order });
}

// Only known fields are copied from the request (so e.g. rating can't be faked)
function pickProductFields(body = {}) {
  const data = {};
  for (const f of PRODUCT_FIELDS) if (body[f] !== undefined) data[f] = body[f];
  if (data.images !== undefined) {
    const ok = Array.isArray(data.images) && data.images.every((u) => typeof u === 'string' && /^https?:\/\/\S+$/.test(u));
    if (!ok) throw httpError(400, 'images must be a list of http(s) URLs');
  }
  return data;
}

// POST /api/admin/products
async function createProduct(req, res) {
  const product = await Product.create(pickProductFields(req.body)); // mongoose validates required fields
  res.status(201).json({ success: true, product });
}

// PUT /api/admin/products/:id
async function updateProduct(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) throw httpError(400, 'Invalid product id');
  const product = await Product.findByIdAndUpdate(req.params.id, pickProductFields(req.body), { new: true, runValidators: true });
  if (!product) throw httpError(404, 'Product not found');
  res.json({ success: true, product });
}

// DELETE /api/admin/products/:id   (carts/wishlists skip deleted products; orders keep their snapshot)
async function deleteProduct(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) throw httpError(400, 'Invalid product id');
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) throw httpError(404, 'Product not found');
  await Review.deleteMany({ product: product._id });
  res.json({ success: true, message: 'Product deleted' });
}

module.exports = { getStats, getAllOrders, updateOrderStatus, createProduct, updateProduct, deleteProduct };
