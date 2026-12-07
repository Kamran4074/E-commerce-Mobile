const mongoose = require('mongoose');
const Cart = require('../models/Cart');
const Order = require('../models/Order');
const Product = require('../models/Product');
const httpError = require('../utils/httpError');

const FREE_SHIPPING_MIN = 999;
const SHIPPING_FEE = 49;
const ADDRESS_FIELDS = ['fullName', 'phone', 'address', 'city', 'state', 'pincode'];

function validateAddress(addr) {
  if (!addr || typeof addr !== 'object') throw httpError(400, 'shippingAddress is required');
  const missing = ADDRESS_FIELDS.filter((f) => !String(addr[f] ?? '').trim());
  if (missing.length) throw httpError(400, `Missing address fields: ${missing.join(', ')}`);
  if (!/^\d{10}$/.test(String(addr.phone))) throw httpError(400, 'Phone must be 10 digits');
  if (!/^\d{6}$/.test(String(addr.pincode))) throw httpError(400, 'Pincode must be 6 digits');
}

// POST /api/order   { shippingAddress, paymentMethod }
async function placeOrder(req, res) {
  const { shippingAddress, paymentMethod = 'COD' } = req.body || {};
  validateAddress(shippingAddress);
  if (!['COD', 'CARD'].includes(paymentMethod)) throw httpError(400, 'paymentMethod must be COD or CARD');

  const cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
  const cartItems = (cart?.items || []).filter((i) => i.product);
  if (!cartItems.length) throw httpError(400, 'Your cart is empty');

  for (const { product, quantity } of cartItems) {
    if (quantity > product.stock) throw httpError(400, `${product.name}: only ${product.stock} left in stock`);
  }

  // Reduce stock. The "stock >= quantity" condition prevents overselling if two
  // orders race each other. If any update fails we roll back the ones already done.
  const reserved = [];
  for (const { product, quantity } of cartItems) {
    const result = await Product.updateOne(
      { _id: product._id, stock: { $gte: quantity } },
      { $inc: { stock: -quantity } }
    );
    if (result.modifiedCount === 0) {
      await Promise.all(reserved.map((r) => Product.updateOne({ _id: r.id }, { $inc: { stock: r.qty } })));
      throw httpError(400, `${product.name} just went out of stock`);
    }
    reserved.push({ id: product._id, qty: quantity });
  }

  // Prices always come from the DB, never from the client
  const items = cartItems.map(({ product, quantity }) => ({
    product: product._id,
    name: product.name,
    image: product.images?.[0],
    price: product.price,
    quantity,
  }));
  const itemsTotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const shippingFee = itemsTotal >= FREE_SHIPPING_MIN ? 0 : SHIPPING_FEE;

  const order = await Order.create({
    user: req.user._id,
    items,
    shippingAddress,
    paymentMethod,
    itemsTotal,
    shippingFee,
    totalAmount: itemsTotal + shippingFee,
  });

  cart.items = [];
  await cart.save();

  res.status(201).json({ success: true, order });
}

// GET /api/orders
async function getMyOrders(req, res) {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json({ success: true, orders });
}

// GET /api/orders/:id
async function getOrderById(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) throw httpError(400, 'Invalid order id');
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
  if (!order) throw httpError(404, 'Order not found');
  res.json({ success: true, order });
}

module.exports = { placeOrder, getMyOrders, getOrderById };
