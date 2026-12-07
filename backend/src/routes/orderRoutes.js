const router = require('express').Router();
const { placeOrder, getMyOrders, getOrderById } = require('../controllers/orderController');
const { protect } = require('../middleware/auth');

router.post('/order', protect, placeOrder);
router.get('/orders', protect, getMyOrders);
router.get('/orders/:id', protect, getOrderById);

module.exports = router;
