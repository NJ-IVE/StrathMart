const { pool } = require('../config/db');

const resolveConversationParties = async (listingId) => {
  const r = await pool.query(
    `SELECT l.seller_id, s.user_id AS seller_user_id
     FROM listings l
     JOIN sellers s ON l.seller_id = s.seller_id
     WHERE l.listing_id = $1 AND l.status != 'removed'`,
    [listingId]
  );
  if (r.rows.length === 0) return null;
  return r.rows[0];
};

exports.getMessageHistory = async (req, res) => {
  try {
    const { listingId } = req.params;
    const { buyerId } = req.query;

    if (!buyerId) {
      return res.status(400).json({ message: 'buyerId query parameter is required.' });
    }

    const parties = await resolveConversationParties(listingId);
    if (!parties) {
      return res.status(404).json({ message: 'Listing not found.' });
    }

    const callerId = req.user.id;
    if (callerId !== buyerId && callerId !== parties.seller_user_id) {
      return res.status(403).json({ message: 'Access denied.' });
    }

    const result = await pool.query(
      `SELECT * FROM chat_messages
       WHERE listing_id = $1
       AND (
         (sender_id = $2 AND receiver_id = $3)
         OR
         (sender_id = $3 AND receiver_id = $2)
       )
       ORDER BY created_at ASC`,
      [listingId, buyerId, parties.seller_user_id]
    );

    return res.status(200).json({ messages: result.rows });
  } catch (err) {
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

exports.markMessagesRead = async (req, res) => {
  try {
    const { listingId } = req.params;
    const { buyerId } = req.query;

    if (!buyerId) {
      return res.status(400).json({ message: 'buyerId query parameter is required.' });
    }

    const parties = await resolveConversationParties(listingId);
    if (!parties) {
      return res.status(404).json({ message: 'Listing not found.' });
    }

    const callerId = req.user.id;
    if (callerId !== buyerId && callerId !== parties.seller_user_id) {
      return res.status(403).json({ message: 'Access denied.' });
    }

    const result = await pool.query(
      `UPDATE chat_messages
       SET is_read = true
       WHERE listing_id = $1
       AND receiver_id = $2
       AND is_read = false`,
      [listingId, callerId]
    );

    return res.status(200).json({ message: `${result.rowCount} message(s) marked as read.` });
  } catch (err) {
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};
