const express = require('express');
const router = express.Router();
const { registerBuyer, registerSeller, login, forgotPassword, resetPassword } = require('../controllers/authController');

// POST /api/auth/register/buyer  — open access, no JWT required
router.post('/register/buyer', registerBuyer);

// POST /api/auth/register/seller — open access, email domain enforced in controller
router.post('/register/seller', registerSeller);

// POST /api/auth/login — universal: student, seller, admin
router.post('/login', login);

// POST /api/auth/forgot-password — generate OTP (sandbox: returned in response)
router.post('/forgot-password', forgotPassword);

// POST /api/auth/reset-password — validate OTP and set new password
router.post('/reset-password', resetPassword);

module.exports = router;
