const express = require('express');
const router = express.Router();

const { authenticateToken } = require('../middleware/auth');
const {
  initiateBuyerPayment,
  handleStkCallback,
  handleDepositCallback,
  initiateB2cDisbursement,
  handleB2cResult,
  queryPaymentStatus,
} = require('../controllers/paymentsController');

router.post('/initiate', authenticateToken, initiateBuyerPayment);
router.post('/callback', handleStkCallback);
router.post('/deposit/callback', handleDepositCallback);
router.post('/disburse', authenticateToken, initiateB2cDisbursement);
router.post('/b2c/result', handleB2cResult);
router.post('/b2c/timeout', (req, res) => {
  return res.status(200).json({ ResultCode: 0, ResultDesc: 'Accepted' });
});
router.get('/status', authenticateToken, queryPaymentStatus);

module.exports = router;
