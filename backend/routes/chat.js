const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { getMessageHistory, markMessagesRead } = require('../controllers/chatController');

router.get('/:listingId/messages', authenticateToken, getMessageHistory);
router.patch('/:listingId/read', authenticateToken, markMessagesRead);

module.exports = router;
