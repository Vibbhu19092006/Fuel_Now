// routes/payments.js
const router = require('express').Router();
const auth   = require('../middleware/auth');
const ctrl   = require('../controllers/paymentController');

router.get('/',                          auth(),             ctrl.getPayments);
router.post('/:orderId/process',         auth(['customer']), ctrl.processPayment);

module.exports = router;
