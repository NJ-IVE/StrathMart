const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const requireAdmin = require('../middleware/requireAdmin');
const { getPendingApplications, approveSeller, rejectSeller, getAllListingsForAdmin, getAnalytics } = require('../controllers/adminController');

// GET  /api/admin/applications                    — list pending seller applications
router.get('/applications', authenticateToken, requireAdmin, getPendingApplications);

// PUT  /api/admin/applications/:sellerId/approve  — approve and delete ID image
router.put('/applications/:sellerId/approve', authenticateToken, requireAdmin, approveSeller);

// PUT  /api/admin/applications/:sellerId/reject   — reject and delete ID image
router.put('/applications/:sellerId/reject', authenticateToken, requireAdmin, rejectSeller);

// GET  /api/admin/listings                        — list all active listings
router.get('/listings', authenticateToken, requireAdmin, getAllListingsForAdmin);

// GET  /api/admin/analytics                       — platform analytics
router.get('/analytics', authenticateToken, requireAdmin, getAnalytics);

module.exports = router;
