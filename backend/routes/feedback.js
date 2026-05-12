// routes/feedback.js
const router = require('express').Router();
const auth   = require('../middleware/auth');
const ctrl   = require('../controllers/feedbackController');

router.get('/',    auth(),             ctrl.getFeedback);
router.post('/',   auth(['customer']), ctrl.createFeedback);

module.exports = router;
