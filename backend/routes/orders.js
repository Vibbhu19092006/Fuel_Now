// routes/orders.js
const router = require('express').Router();
const auth   = require('../middleware/auth');
const ctrl   = require('../controllers/orderController');

router.get('/',              auth(),              ctrl.getOrders);
router.get('/:id',           auth(),              ctrl.getOrderById);
router.post('/',             auth(['customer']),  ctrl.createOrder);
router.patch('/:id/status',  auth(['admin']),     ctrl.updateOrderStatus);
router.delete('/:id',        auth(['customer']),  ctrl.cancelOrder);

module.exports = router;
