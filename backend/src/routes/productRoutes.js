const router = require('express').Router();
const { getProducts, getCategories, getProductById } = require('../controllers/productController');
const { getReviews, upsertReview, deleteReview } = require('../controllers/reviewController');
const { protect } = require('../middleware/auth');

router.get('/', getProducts);
router.get('/categories', getCategories); // must be before "/:id"
router.get('/:id', getProductById);

router.get('/:id/reviews', getReviews);
router.post('/:id/reviews', protect, upsertReview);
router.delete('/:id/reviews', protect, deleteReview);

module.exports = router;
