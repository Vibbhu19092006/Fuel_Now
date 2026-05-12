// routes/admin.js
const router = require('express').Router();
const auth   = require('../middleware/auth');
const ctrl   = require('../controllers/adminController');

router.get('/users',                  auth(['admin']), ctrl.getUsers);
router.patch('/users/:id/toggle',     auth(['admin']), ctrl.toggleUser);
router.get('/inventory',              auth(['admin']), ctrl.getInventory);
router.patch('/inventory/:fuelId',    auth(['admin']), ctrl.updateInventory);
router.get('/reports/summary',        auth(['admin']), ctrl.getSummaryReport);
router.get('/reports/orders',         auth(['admin']), ctrl.getOrderReport);
router.get('/drivers',                auth(['admin']), ctrl.getDrivers);

module.exports = router;
