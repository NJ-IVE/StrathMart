const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { submitRating, getUserRatings } = require('../controllers/ratingsController');

router.post('/', authenticateToken, submitRating);
router.get('/:userId', getUserRatings);

module.exports = router;
