// routes/delivery.js
const router = require('express').Router();
const auth   = require('../middleware/auth');
const ctrl   = require('../controllers/deliveryController');

router.get('/',                  auth(['admin','delivery']),  ctrl.getDeliveries);
router.patch('/:id/assign',      auth(['admin']),             ctrl.assignDriver);
router.patch('/:id/status',      auth(['admin','delivery']),  ctrl.updateDeliveryStatus);

module.exports = router;
