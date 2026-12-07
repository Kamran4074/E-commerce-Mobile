const router = require('express').Router();
const admin = require('../controllers/adminController');
const { protect, adminOnly } = require('../middleware/auth');

router.use(protect, adminOnly); // every admin route needs a logged-in admin

router.get('/stats', admin.getStats);
router.get('/orders', admin.getAllOrders);
router.put('/orders/:id/status', admin.updateOrderStatus);
router.post('/products', admin.createProduct);
router.put('/products/:id', admin.updateProduct);
router.delete('/products/:id', admin.deleteProduct);

module.exports = router;
