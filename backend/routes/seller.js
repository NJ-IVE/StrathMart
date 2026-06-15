const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { uploadStudentId } = require('../controllers/sellerController');

// POST /api/seller/upload-id — seller only, Multer errors returned as JSON
router.post('/upload-id', authenticateToken, (req, res, next) => {
  upload.single('student_id')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: err.message });
    }
    next();
  });
}, uploadStudentId);

module.exports = router;
