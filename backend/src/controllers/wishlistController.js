const mongoose = require('mongoose');
const User = require('../models/User');
const Product = require('../models/Product');
const httpError = require('../utils/httpError');

async function sendWishlist(res, userId, status = 200) {
  const user = await User.findById(userId).populate('wishlist');
  // drop products that were deleted
  res.status(status).json({ success: true, products: user.wishlist.filter(Boolean) });
}

// GET /api/wishlist
async function getWishlist(req, res) {
  await sendWishlist(res, req.user._id);
}

// POST /api/wishlist/:productId
async function addToWishlist(req, res) {
  const { productId } = req.params;
  if (!mongoose.isValidObjectId(productId)) throw httpError(400, 'Invalid product id');
  if (!(await Product.exists({ _id: productId }))) throw httpError(404, 'Product not found');

  await User.updateOne({ _id: req.user._id }, { $addToSet: { wishlist: productId } }); // no duplicates
  await sendWishlist(res, req.user._id, 201);
}

// DELETE /api/wishlist/:productId
async function removeFromWishlist(req, res) {
  const { productId } = req.params;
  if (!mongoose.isValidObjectId(productId)) throw httpError(400, 'Invalid product id');

  await User.updateOne({ _id: req.user._id }, { $pull: { wishlist: productId } });
  await sendWishlist(res, req.user._id);
}

module.exports = { getWishlist, addToWishlist, removeFromWishlist };
