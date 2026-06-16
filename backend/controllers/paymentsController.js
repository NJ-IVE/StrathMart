const { pool } = require('../config/db');
const daraja = require('../config/daraja');

const DEPOSIT_AMOUNT = parseInt(process.env.MPESA_DEPOSIT_AMOUNT || '200', 10);

const getMeta = (items, name) => {
  const item = items.find((i) => i.Name === name);
  return item ? item.Value : null;
};

// 1. initiateBuyerPayment — POST /api/payments/initiate  (authenticated buyer)
exports.initiateBuyerPayment = async (req, res) => {
  try {
    const buyerId = req.user.id;
    const { listing_id } = req.body;

    if (!listing_id) {
      return res.status(400).json({ error: 'listing_id is required.' });
    }

    const listingResult = await pool.query(
      `SELECT l.listing_id, l.seller_id, l.price, l.status, l.title
       FROM listings l
       WHERE l.listing_id = $1`,
      [listing_id]
    );
    const listing = listingResult.rows[0];
    if (!listing) {
      return res.status(404).json({ error: 'Listing not found.' });
    }
    if (listing.status !== 'active') {
      return res.status(409).json({ error: 'Listing is not available for purchase.' });
    }

    const sellerCheck = await pool.query(
      'SELECT can_publish FROM sellers WHERE seller_id = $1',
      [listing.seller_id]
    );
    if (!sellerCheck.rows[0]?.can_publish) {
      return res.status(403).json({ error: 'Seller is not authorised to receive payments.' });
    }

    const buyerResult = await pool.query(
      'SELECT phone_number FROM users WHERE user_id = $1',
      [buyerId]
    );
    const buyer = buyerResult.rows[0];
    if (!buyer || !buyer.phone_number) {
      return res.status(400).json({ error: 'A phone number is required on your account to pay.' });
    }

    const txResult = await pool.query(
      `INSERT INTO transactions (listing_id, buyer_id, seller_id, amount, status, initiated_at)
       VALUES ($1, $2, $3, $4, 'initiated', NOW())
       RETURNING transaction_id`,
      [listing_id, buyerId, listing.seller_id, listing.price]
    );
    const transactionId = txResult.rows[0].transaction_id;

    const stkResponse = await daraja.stkPush(
      buyer.phone_number,
      listing.price,
      process.env.MPESA_CALLBACK_URL,
      listing_id.replace(/-/g, '').slice(0, 12),
      'ListingPayment'
    );

    const checkoutRequestId = stkResponse.CheckoutRequestID;

    await pool.query(
      `UPDATE transactions
       SET mpesa_checkout_request_id = $1, status = 'pending'
       WHERE transaction_id = $2`,
      [checkoutRequestId, transactionId]
    );

    return res.status(200).json({
      message: 'STK Push sent. Awaiting payment confirmation.',
      transaction_id: transactionId,
      checkout_request_id: checkoutRequestId,
    });
  } catch (err) {
    console.error('[initiateBuyerPayment]', err);
    return res.status(500).json({ error: 'Payment initiation failed.' });
  }
};

// 2. handleStkCallback — Daraja-facing, always returns 200
exports.handleStkCallback = async (req, res) => {
  try {
    const callback = req.body?.Body?.stkCallback;
    if (!callback) {
      return res.status(200).json({ ResultCode: 0, ResultDesc: 'Accepted' });
    }

    const { CheckoutRequestID, ResultCode, CallbackMetadata } = callback;

    const txResult = await pool.query(
      'SELECT transaction_id, status, listing_id, buyer_id FROM transactions WHERE mpesa_checkout_request_id = $1',
      [CheckoutRequestID]
    );
    if (!txResult.rows.length) {
      return res.status(200).json({ ResultCode: 0, ResultDesc: 'Accepted' });
    }

    const tx = txResult.rows[0];

    // Idempotency guard
    if (tx.status === 'completed' || tx.status === 'failed') {
      return res.status(200).json({ ResultCode: 0, ResultDesc: 'Already processed' });
    }

    if (ResultCode === 0) {
      const receipt = getMeta(CallbackMetadata.Item, 'MpesaReceiptNumber');

      await pool.query(
        `UPDATE transactions
         SET status = 'completed', mpesa_receipt_number = $1, completed_at = NOW()
         WHERE transaction_id = $2`,
        [receipt, tx.transaction_id]
      );

      // Mark listing sold
      await pool.query(
        `UPDATE listings
         SET status = 'sold', updated_at = NOW()
         FROM transactions t
         WHERE listings.listing_id = t.listing_id AND t.transaction_id = $1`,
        [tx.transaction_id]
      );

      // Mark the most recent pending payment_request in this chat as accepted
      await pool.query(
        `UPDATE chat_messages
         SET message_meta = message_meta || '{"offer_status": "accepted"}'::jsonb
         WHERE message_id = (
           SELECT message_id
           FROM chat_messages
           WHERE listing_id = $1
             AND receiver_id = $2
             AND message_meta->>'type' = 'payment_request'
             AND message_meta->>'offer_status' = 'pending'
           ORDER BY created_at DESC
           LIMIT 1
         )`,
        [tx.listing_id, tx.buyer_id]
      );
    } else {
      await pool.query(
        `UPDATE transactions SET status = 'failed' WHERE transaction_id = $1`,
        [tx.transaction_id]
      );
    }

    return res.status(200).json({ ResultCode: 0, ResultDesc: 'Accepted' });
  } catch (err) {
    console.error('[handleStkCallback]', err);
    return res.status(200).json({ ResultCode: 0, ResultDesc: 'Accepted' });
  }
};

// 3. initiateDepositPayment — internal function (called by adminController, not an HTTP handler)
exports.initiateDepositPayment = async (sellerId) => {
  const sellerResult = await pool.query(
    `SELECT s.seller_id, u.phone_number
     FROM sellers s
     JOIN users u ON s.user_id = u.user_id
     WHERE s.seller_id = $1`,
    [sellerId]
  );
  const seller = sellerResult.rows[0];
  if (!seller) throw new Error('Seller not found.');
  if (!seller.phone_number) throw new Error('Seller has no phone number on record.');

  const depositResult = await pool.query(
    `INSERT INTO deposit_records (seller_id, amount, deposit_type, status, initiated_at)
     VALUES ($1, $2, 'security_deposit', 'initiated', NOW())
     RETURNING deposit_id`,
    [sellerId, DEPOSIT_AMOUNT]
  );
  const depositId = depositResult.rows[0].deposit_id;

  const stkResponse = await daraja.stkPush(
    seller.phone_number,
    DEPOSIT_AMOUNT,
    process.env.MPESA_DEPOSIT_CALLBACK_URL,
    'DEPOSIT',
    'SecurityDeposit'
  );

  const checkoutRequestId = stkResponse.CheckoutRequestID;

  await pool.query(
    `UPDATE deposit_records
     SET mpesa_checkout_request_id = $1, status = 'pending'
     WHERE deposit_id = $2`,
    [checkoutRequestId, depositId]
  );

  await pool.query(
    `UPDATE sellers SET deposit_status = 'pending', updated_at = NOW() WHERE seller_id = $1`,
    [sellerId]
  );

  return { deposit_id: depositId, checkout_request_id: checkoutRequestId };
};

// 4. handleDepositCallback — Daraja-facing, always returns 200
exports.handleDepositCallback = async (req, res) => {
  try {
    const callback = req.body?.Body?.stkCallback;
    if (!callback) {
      return res.status(200).json({ ResultCode: 0, ResultDesc: 'Accepted' });
    }

    const { CheckoutRequestID, ResultCode, CallbackMetadata } = callback;

    const depositResult = await pool.query(
      `SELECT deposit_id, seller_id, status
       FROM deposit_records
       WHERE mpesa_checkout_request_id = $1 AND deposit_type = 'security_deposit'`,
      [CheckoutRequestID]
    );
    if (!depositResult.rows.length) {
      return res.status(200).json({ ResultCode: 0, ResultDesc: 'Accepted' });
    }

    const deposit = depositResult.rows[0];

    // Idempotency guard
    if (deposit.status === 'completed' || deposit.status === 'failed') {
      return res.status(200).json({ ResultCode: 0, ResultDesc: 'Already processed' });
    }

    if (ResultCode === 0) {
      const receipt = getMeta(CallbackMetadata.Item, 'MpesaReceiptNumber');

      await pool.query(
        `UPDATE deposit_records
         SET status = 'completed', mpesa_receipt_number = $1, completed_at = NOW()
         WHERE deposit_id = $2`,
        [receipt, deposit.deposit_id]
      );

      // Unlock seller publishing
      await pool.query(
        `UPDATE sellers
         SET deposit_status = 'paid', can_publish = true, updated_at = NOW()
         WHERE seller_id = $1`,
        [deposit.seller_id]
      );
    } else {
      await pool.query(
        `UPDATE deposit_records SET status = 'failed' WHERE deposit_id = $1`,
        [deposit.deposit_id]
      );

      await pool.query(
        `UPDATE sellers SET deposit_status = 'unpaid', updated_at = NOW() WHERE seller_id = $1`,
        [deposit.seller_id]
      );
    }

    return res.status(200).json({ ResultCode: 0, ResultDesc: 'Accepted' });
  } catch (err) {
    console.error('[handleDepositCallback]', err);
    return res.status(200).json({ ResultCode: 0, ResultDesc: 'Accepted' });
  }
};

// 5. initiateB2cDisbursement — POST /api/payments/disburse  (admin only)
// Body: { seller_id, type: 'refund' | 'forfeiture' }
exports.initiateB2cDisbursement = async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required.' });
    }

    const { seller_id, type } = req.body;
    if (!seller_id || !['refund', 'forfeiture'].includes(type)) {
      return res.status(400).json({ error: 'seller_id and type (refund|forfeiture) are required.' });
    }

    const sellerResult = await pool.query(
      `SELECT s.seller_id, s.deposit_status, u.phone_number
       FROM sellers s
       JOIN users u ON s.user_id = u.user_id
       WHERE s.seller_id = $1`,
      [seller_id]
    );
    const seller = sellerResult.rows[0];
    if (!seller) {
      return res.status(404).json({ error: 'Seller not found.' });
    }
    if (seller.deposit_status !== 'paid') {
      return res.status(409).json({ error: 'No paid deposit found for this seller.' });
    }

    if (type === 'forfeiture') {
      await pool.query(
        `INSERT INTO deposit_records (seller_id, amount, deposit_type, status, initiated_at, completed_at)
         VALUES ($1, $2, 'forfeiture', 'completed', NOW(), NOW())`,
        [seller_id, DEPOSIT_AMOUNT]
      );

      await pool.query(
        `UPDATE sellers
         SET deposit_status = 'forfeited', can_publish = false, updated_at = NOW()
         WHERE seller_id = $1`,
        [seller_id]
      );

      return res.status(200).json({ message: 'Security deposit forfeited.' });
    }

    // type === 'refund'
    if (!seller.phone_number) {
      return res.status(400).json({ error: 'Seller has no phone number on record.' });
    }

    // Guard against concurrent refund attempt
    const inFlight = await pool.query(
      `SELECT deposit_id FROM deposit_records
       WHERE seller_id = $1 AND deposit_type = 'refund' AND status = 'pending'`,
      [seller_id]
    );
    if (inFlight.rows.length) {
      return res.status(409).json({ error: 'A refund disbursement is already in progress.' });
    }

    const depositResult = await pool.query(
      `INSERT INTO deposit_records (seller_id, amount, deposit_type, status, initiated_at)
       VALUES ($1, $2, 'refund', 'initiated', NOW())
       RETURNING deposit_id`,
      [seller_id, DEPOSIT_AMOUNT]
    );
    const depositId = depositResult.rows[0].deposit_id;

    const b2cResponse = await daraja.b2cDisbursement(
      seller.phone_number,
      DEPOSIT_AMOUNT,
      `Refund-${depositId.slice(0, 8)}`,
      'Security deposit refund'
    );

    const conversationId = b2cResponse.ConversationID;

    await pool.query(
      `UPDATE deposit_records
       SET mpesa_checkout_request_id = $1, status = 'pending'
       WHERE deposit_id = $2`,
      [conversationId, depositId]
    );

    return res.status(200).json({
      message: 'B2C refund initiated. Awaiting disbursement confirmation.',
      deposit_id: depositId,
      conversation_id: conversationId,
    });
  } catch (err) {
    console.error('[initiateB2cDisbursement]', err);
    return res.status(500).json({ error: 'B2C disbursement failed.' });
  }
};

// 6. handleB2cResult — Daraja-facing, always returns 200
exports.handleB2cResult = async (req, res) => {
  try {
    const result = req.body?.Result;
    if (!result) {
      return res.status(200).json({ ResultCode: 0, ResultDesc: 'Accepted' });
    }

    const { ConversationID, ResultCode } = result;

    const depositResult = await pool.query(
      `SELECT deposit_id, seller_id, status
       FROM deposit_records
       WHERE mpesa_checkout_request_id = $1 AND deposit_type = 'refund'`,
      [ConversationID]
    );
    if (!depositResult.rows.length) {
      return res.status(200).json({ ResultCode: 0, ResultDesc: 'Accepted' });
    }

    const deposit = depositResult.rows[0];

    // Idempotency guard
    if (deposit.status === 'completed' || deposit.status === 'failed') {
      return res.status(200).json({ ResultCode: 0, ResultDesc: 'Already processed' });
    }

    if (ResultCode === 0) {
      const params = result.ResultParameters?.ResultParameter || [];
      const receiptItem = params.find((p) => p.Key === 'TransactionReceipt');
      const receipt = receiptItem ? receiptItem.Value : null;

      await pool.query(
        `UPDATE deposit_records
         SET status = 'completed', mpesa_receipt_number = $1, completed_at = NOW()
         WHERE deposit_id = $2`,
        [receipt, deposit.deposit_id]
      );

      await pool.query(
        `UPDATE sellers
         SET deposit_status = 'refunded', can_publish = false, updated_at = NOW()
         WHERE seller_id = $1`,
        [deposit.seller_id]
      );
    } else {
      await pool.query(
        `UPDATE deposit_records SET status = 'failed' WHERE deposit_id = $1`,
        [deposit.deposit_id]
      );
      // B2C failed — deposit is still held; deposit_status remains 'paid'
    }

    return res.status(200).json({ ResultCode: 0, ResultDesc: 'Accepted' });
  } catch (err) {
    console.error('[handleB2cResult]', err);
    return res.status(200).json({ ResultCode: 0, ResultDesc: 'Accepted' });
  }
};

// 7. queryPaymentStatus — GET /api/payments/status?checkout_request_id=...  (authenticated)
exports.queryPaymentStatus = async (req, res) => {
  try {
    const { checkout_request_id } = req.query;
    if (!checkout_request_id) {
      return res.status(400).json({ error: 'checkout_request_id query parameter is required.' });
    }

    const statusResponse = await daraja.queryTransactionStatus(checkout_request_id);

    return res.status(200).json({ status: statusResponse });
  } catch (err) {
    console.error('[queryPaymentStatus]', err);
    return res.status(500).json({ error: 'Status query failed.' });
  }
};
