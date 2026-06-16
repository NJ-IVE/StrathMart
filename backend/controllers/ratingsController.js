const { pool } = require('../config/db');

exports.submitRating = async (req, res, next) => {
  try {
    const { transaction_id, ratee_id, score, comment } = req.body;

    if (!transaction_id || !ratee_id || score === undefined || score === null || score === '') {
      return res.status(400).json({ error: 'transaction_id, ratee_id and score are required' });
    }

    const parsedScore = parseInt(score, 10);
    if (!Number.isInteger(parsedScore) || parsedScore < 1 || parsedScore > 5) {
      return res.status(400).json({ error: 'score must be an integer between 1 and 5' });
    }

    const txResult = await pool.query(
      `SELECT t.transaction_id, t.buyer_id, t.seller_id, t.status,
              s.user_id AS seller_user_id
       FROM transactions t
       JOIN sellers s ON t.seller_id = s.seller_id
       WHERE t.transaction_id = $1`,
      [transaction_id]
    );
    if (txResult.rows.length === 0) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    const transaction = txResult.rows[0];

    if (transaction.status !== 'completed') {
      return res.status(422).json({ error: 'Rating can only be submitted for a completed transaction' });
    }

    const rater_id = req.user.id;

    if (rater_id !== transaction.buyer_id && rater_id !== transaction.seller_user_id) {
      return res.status(403).json({ error: 'Caller is not a party to this transaction' });
    }

    if (ratee_id === rater_id) {
      return res.status(400).json({ error: 'Cannot rate yourself' });
    }

    if (rater_id === transaction.buyer_id && ratee_id !== transaction.seller_user_id) {
      return res.status(400).json({ error: 'Invalid ratee for this transaction' });
    }

    if (rater_id === transaction.seller_user_id && ratee_id !== transaction.buyer_id) {
      return res.status(400).json({ error: 'Invalid ratee for this transaction' });
    }

    const result = await pool.query(
      'INSERT INTO ratings (transaction_id, rater_id, ratee_id, score, comment) VALUES ($1,$2,$3,$4,$5) RETURNING *',
      [transaction_id, rater_id, ratee_id, parsedScore, comment || null]
    );

    return res.status(201).json({ message: 'Rating submitted', rating: result.rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Rating already submitted for this transaction by this user' });
    }
    next(err);
  }
};

exports.getUserRatings = async (req, res, next) => {
  try {
    const { userId } = req.params;

    const ratingsResult = await pool.query(
      `SELECT r.rating_id, r.transaction_id, r.rater_id, r.score, r.comment, r.created_at,
              u.full_name AS rater_name
       FROM ratings r
       JOIN users u ON u.user_id = r.rater_id
       WHERE r.ratee_id = $1
       ORDER BY r.created_at DESC`,
      [userId]
    );

    const statsResult = await pool.query(
      'SELECT ROUND(AVG(score)::numeric, 2) AS average_score, COUNT(*) AS total_ratings FROM ratings WHERE ratee_id = $1',
      [userId]
    );

    const { average_score, total_ratings } = statsResult.rows[0];

    return res.status(200).json({
      user_id: userId,
      average_score: average_score !== null ? Number(average_score) : null,
      total_ratings: parseInt(total_ratings, 10),
      ratings: ratingsResult.rows,
    });
  } catch (err) {
    next(err);
  }
};
