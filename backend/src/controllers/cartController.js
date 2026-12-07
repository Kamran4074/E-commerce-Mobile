const mongoose = require('mongoose');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const httpError = require('../utils/httpError');

// Returns the cart in the shape the app needs: populated items + totals
async function buildCartResponse(userId) {
  const cart = await Cart.findOne({ user: userId }).populate('items.product');
  // Drop items whose product was deleted
  const items = (cart?.items || []).filter((i) => i.product);

  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
  const totalPrice = items.reduce((sum, i) => sum + i.quantity * i.product.price, 0);

  return { success: true, items, totalItems, totalPrice };
}

function parseQuantity(value, { allowZero = false } = {}) {
  const qty = value === undefined ? 1 : Number(value);
  const min = allowZero ? 0 : 1;
  if (!Number.isInteger(qty) || qty < min) {
    throw httpError(400, `Quantity must be a whole number ${allowZero ? '>= 0' : '>= 1'}`);
  }
  return qty;
}

async function findProductOr404(productId) {
  if (!mongoose.isValidObjectId(productId)) throw httpError(400, 'Invalid product id');
  const product = await Product.findById(productId);
  if (!product) throw httpError(404, 'Product not found');
  return product;
}

// GET /api/cart
async function getCart(req, res) {
  res.json(await buildCartResponse(req.user._id));
}

// POST /api/cart   { productId, quantity }
async function addToCart(req, res) {
  const { productId } = req.body || {};
  if (!productId) throw httpError(400, 'productId is required');
  const quantity = parseQuantity(req.body.quantity);
  const product = await findProductOr404(productId);

  const cart = (await Cart.findOne({ user: req.user._id })) || new Cart({ user: req.user._id, items: [] });
  const item = cart.items.find((i) => i.product.equals(product._id));
  const newQty = (item ? item.quantity : 0) + quantity;

  if (newQty > product.stock) throw httpError(400, `Only ${product.stock} in stock`);

  if (item) item.quantity = newQty;
  else cart.items.push({ product: product._id, quantity });

  await cart.save();
  res.status(201).json(await buildCartResponse(req.user._id));
}

// PUT /api/cart/:productId   { quantity }   (0 removes the item)
async function updateCartItem(req, res) {
  const quantity = parseQuantity(req.body?.quantity, { allowZero: true });
  const product = await findProductOr404(req.params.productId);

  const cart = await Cart.findOne({ user: req.user._id });
  const item = cart?.items.find((i) => i.product.equals(product._id));
  if (!item) throw httpError(404, 'Item not in cart');

  if (quantity === 0) {
    cart.items = cart.items.filter((i) => !i.product.equals(product._id));
  } else {
    if (quantity > product.stock) throw httpError(400, `Only ${product.stock} in stock`);
    item.quantity = quantity;
  }

  await cart.save();
  res.json(await buildCartResponse(req.user._id));
}

// DELETE /api/cart/:productId
async function removeCartItem(req, res) {
  if (!mongoose.isValidObjectId(req.params.productId)) throw httpError(400, 'Invalid product id');

  const cart = await Cart.findOne({ user: req.user._id });
  const before = cart?.items.length || 0;
  if (cart) {
    cart.items = cart.items.filter((i) => !i.product.equals(req.params.productId));
    await cart.save();
  }
  if (!cart || cart.items.length === before) throw httpError(404, 'Item not in cart');

  res.json(await buildCartResponse(req.user._id));
}

// DELETE /api/cart
async function clearCart(req, res) {
  await Cart.updateOne({ user: req.user._id }, { $set: { items: [] } });
  res.json(await buildCartResponse(req.user._id));
}

module.exports = { getCart, addToCart, updateCartItem, removeCartItem, clearCart };
