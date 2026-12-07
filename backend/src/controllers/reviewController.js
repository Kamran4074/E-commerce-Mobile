const mongoose = require('mongoose');
const Review = require('../models/Review');
const Product = require('../models/Product');
const httpError = require('../utils/httpError');

// Product.rating / numReviews always come from the real reviews
async function updateProductRating(productId) {
  const [stats] = await Review.aggregate([
    { $match: { product: new mongoose.Types.ObjectId(productId) } },
    { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  await Product.updateOne(
    { _id: productId },
    { rating: stats ? Math.round(stats.avg * 10) / 10 : 0, numReviews: stats ? stats.count : 0 }
  );
}

async function findProductOr404(id) {
  if (!mongoose.isValidObjectId(id)) throw httpError(400, 'Invalid product id');
  const product = await Product.findById(id);
  if (!product) throw httpError(404, 'Product not found');
  return product;
}

// GET /api/products/:id/reviews
async function getReviews(req, res) {
  await findProductOr404(req.params.id);
  const reviews = await Review.find({ product: req.params.id }).sort({ createdAt: -1 }).limit(50);
  res.json({ success: true, reviews });
}

// POST /api/products/:id/reviews   { rating, comment }  (creates or updates your review)
async function upsertReview(req, res) {
  const product = await findProductOr404(req.params.id);
  const { rating, comment = '' } = req.body || {};

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw httpError(400, 'Rating must be a whole number from 1 to 5');
  if (typeof comment !== 'string') throw httpError(400, 'Comment must be text');
  if (comment.length > 1000) throw httpError(400, 'Comment is too long (max 1000 characters)');

  const review = await Review.findOneAndUpdate(
    { product: product._id, user: req.user._id },
    { rating, comment: comment.trim(), name: req.user.name },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );
  await updateProductRating(product._id);

  res.status(201).json({ success: true, review });
}

// DELETE /api/products/:id/reviews   (deletes your review)
async function deleteReview(req, res) {
  await findProductOr404(req.params.id);
  const result = await Review.deleteOne({ product: req.params.id, user: req.user._id });
  if (!result.deletedCount) throw httpError(404, 'You have not reviewed this product');
  await updateProductRating(req.params.id);
  res.json({ success: true, message: 'Review deleted' });
}

module.exports = { getReviews, upsertReview, deleteReview, updateProductRating };
