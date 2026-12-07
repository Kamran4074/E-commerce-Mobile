const router = require('express').Router();
const c = require('../controllers/cartController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/', c.getCart);
router.post('/', c.addToCart);
router.delete('/', c.clearCart);
router.put('/:productId', c.updateCartItem);
router.delete('/:productId', c.removeCartItem);

module.exports = router;
