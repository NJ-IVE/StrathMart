const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { getMe, updateMe, deleteMe } = require('../controllers/usersController');

router.get('/me', authenticateToken, getMe);
router.put('/me', authenticateToken, updateMe);
router.delete('/me', authenticateToken, deleteMe);

module.exports = router;
