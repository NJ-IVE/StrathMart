const path = require('path');
const fs = require('fs');
const { pool } = require('../config/db');
const { initiateDepositPayment } = require('./paymentsController');

exports.getPendingApplications = async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required.' });
    }

    const result = await pool.query(
      `SELECT s.seller_id, s.user_id, s.verification_status, s.student_id_image_path,
              s.created_at, u.full_name, u.email, u.phone_number
       FROM sellers s
       JOIN users u ON s.user_id = u.user_id
       WHERE s.verification_status = 'pending'
       ORDER BY s.created_at ASC`
    );

    return res.status(200).json({ applications: result.rows });
  } catch (err) {
    console.error('[getPendingApplications]', err);
    return res.status(500).json({ error: 'Failed to retrieve applications.' });
  }
};

exports.approveSeller = async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required.' });
    }

    const { sellerId } = req.params;
    const { bypass_deposit } = req.body;

    const sellerResult = await pool.query(
      'SELECT seller_id, user_id, verification_status, student_id_image_path FROM sellers WHERE seller_id = $1',
      [sellerId]
    );

    const seller = sellerResult.rows[0];

    if (!seller) {
      return res.status(404).json({ error: 'Seller application not found.' });
    }
    if (seller.verification_status === 'approved') {
      return res.status(409).json({ error: 'This application is already approved.' });
    }

    if (seller.student_id_image_path !== null) {
      const absPath = path.join(__dirname, '..', seller.student_id_image_path);
      try {
        fs.unlinkSync(absPath);
      } catch (err) {
        if (err.code !== 'ENOENT') {
          throw err;
        }
        console.warn('[approveSeller] ID image already absent:', absPath);
      }
    }

    if (bypass_deposit) {
      await pool.query(
        `UPDATE sellers
         SET verification_status = 'approved',
             student_id_image_path = NULL,
             reviewed_by = $1,
             reviewed_at = NOW(),
             updated_at = NOW(),
             deposit_status = 'paid',
             can_publish = true
         WHERE seller_id = $2`,
        [req.user.id, sellerId]
      );
      return res.status(200).json({ message: 'Seller approved with deposit waived. Seller can now publish listings.' });
    }

    await pool.query(
      `UPDATE sellers
       SET verification_status = 'approved',
           student_id_image_path = NULL,
           reviewed_by = $1,
           reviewed_at = NOW(),
           updated_at = NOW()
       WHERE seller_id = $2`,
      [req.user.id, sellerId]
    );

    try {
      await initiateDepositPayment(sellerId);
    } catch (depositErr) {
      console.error('[approveSeller] Deposit STK Push failed:', depositErr.message);
      // Approval stands — seller is verified. Admin must manually retry the deposit trigger.
    }

    return res.status(200).json({ message: 'Seller approved. Identification document deleted.' });
  } catch (err) {
    console.error('[approveSeller]', err);
    return res.status(500).json({ error: 'Approval failed.' });
  }
};

exports.rejectSeller = async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required.' });
    }

    const { sellerId } = req.params;

    const sellerResult = await pool.query(
      'SELECT seller_id, verification_status, student_id_image_path FROM sellers WHERE seller_id = $1',
      [sellerId]
    );

    const seller = sellerResult.rows[0];

    if (!seller) {
      return res.status(404).json({ error: 'Seller application not found.' });
    }
    if (seller.verification_status === 'rejected') {
      return res.status(409).json({ error: 'This application is already rejected.' });
    }

    if (seller.student_id_image_path !== null) {
      const absPath = path.join(__dirname, '..', seller.student_id_image_path);
      try {
        fs.unlinkSync(absPath);
      } catch (err) {
        if (err.code !== 'ENOENT') {
          throw err;
        }
        console.warn('[rejectSeller] ID image already absent:', absPath);
      }
    }

    await pool.query(
      `UPDATE sellers
       SET verification_status = 'rejected',
           student_id_image_path = NULL,
           reviewed_by = $1,
           reviewed_at = NOW(),
           updated_at = NOW()
       WHERE seller_id = $2`,
      [req.user.id, sellerId]
    );

    return res.status(200).json({ message: 'Seller application rejected. Identification document deleted.' });
  } catch (err) {
    console.error('[rejectSeller]', err);
    return res.status(500).json({ error: 'Rejection failed.' });
  }
};

exports.getAllListingsForAdmin = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT l.listing_id, l.title, l.price, l.category, l.status, l.created_at,
             u.full_name AS seller_name, u.email AS seller_email
      FROM listings l
      JOIN sellers s ON l.seller_id = s.seller_id
      JOIN users u ON s.user_id = u.user_id
      WHERE l.status = 'active'
      ORDER BY l.created_at DESC
    `);
    res.json({ listings: result.rows });
  } catch (err) {
    console.error('getAllListingsForAdmin error:', err);
    res.status(500).json({ error: 'Server error.' });
  }
};

exports.getAnalytics = async (req, res) => {
  try {
    const [
      userCounts,
      sellerCounts,
      listingCounts,
      transactionStats,
      ratingStats,
      recentSignups,
    ] = await Promise.all([
      pool.query(`SELECT role, COUNT(*)::int AS count FROM users WHERE is_active = true GROUP BY role`),
      pool.query(`SELECT verification_status, COUNT(*)::int AS count FROM sellers GROUP BY verification_status`),
      pool.query(`SELECT status, COUNT(*)::int AS count FROM listings GROUP BY status`),
      pool.query(`
        SELECT
          COUNT(*)::int AS total_transactions,
          COUNT(*) FILTER (WHERE status = 'completed')::int AS completed_transactions,
          COALESCE(SUM(amount) FILTER (WHERE status = 'completed'), 0)::numeric AS total_revenue
        FROM transactions
      `),
      pool.query(`SELECT COUNT(*)::int AS total_ratings, COALESCE(AVG(score), 0)::numeric AS average_score FROM ratings`),
      pool.query(`
        SELECT DATE(created_at) AS signup_date, COUNT(*)::int AS count
        FROM users
        WHERE created_at >= NOW() - INTERVAL '14 days'
        GROUP BY DATE(created_at)
        ORDER BY signup_date ASC
      `),
    ]);

    res.json({
      users_by_role: userCounts.rows,
      sellers_by_status: sellerCounts.rows,
      listings_by_status: listingCounts.rows,
      transactions: transactionStats.rows[0],
      ratings: {
        total_ratings: ratingStats.rows[0].total_ratings,
        average_score: Number(ratingStats.rows[0].average_score).toFixed(2),
      },
      signups_last_14_days: recentSignups.rows,
    });
  } catch (err) {
    console.error('getAnalytics error:', err);
    res.status(500).json({ error: 'Server error.' });
  }
};
