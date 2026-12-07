const router = require('express').Router();
const { savePushToken, removePushToken } = require('../controllers/pushController');
const { protect } = require('../middleware/auth');

router.put('/push-token', protect, savePushToken);
router.delete('/push-token', protect, removePushToken);

module.exports = router;
