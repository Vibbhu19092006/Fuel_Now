// routes/fuels.js
const router = require('express').Router();
const auth   = require('../middleware/auth');
const ctrl   = require('../controllers/fuelController');

router.get('/',        ctrl.getFuels);
router.post('/',       auth(['admin']), ctrl.createFuel);
router.patch('/:id',   auth(['admin']), ctrl.updateFuel);

module.exports = router;
