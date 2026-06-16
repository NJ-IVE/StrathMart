const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { getPendingApplications, approveSeller, rejectSeller, getAllListingsForAdmin } = require('../controllers/adminController');

// GET  /api/admin/applications                    — list pending seller applications
router.get('/applications', authenticateToken, getPendingApplications);

// PUT  /api/admin/applications/:sellerId/approve  — approve and delete ID image
router.put('/applications/:sellerId/approve', authenticateToken, approveSeller);

// PUT  /api/admin/applications/:sellerId/reject   — reject and delete ID image
router.put('/applications/:sellerId/reject', authenticateToken, rejectSeller);

// GET  /api/admin/listings                        — list all active listings
router.get('/listings', authenticateToken, getAllListingsForAdmin);

module.exports = router;
