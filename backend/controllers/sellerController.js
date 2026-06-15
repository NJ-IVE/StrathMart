const path = require('path');
const fs = require('fs');
const { pool } = require('../config/db');

exports.uploadStudentId = async (req, res) => {
  try {
    if (req.user.role !== 'seller') {
      return res.status(403).json({ error: 'This action is restricted to sellers.' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded. Please attach a JPEG or PNG image of your student identification.' });
    }

    const filePath = 'uploads/' + req.file.filename;

    const sellerResult = await pool.query(
      'SELECT seller_id, verification_status FROM sellers WHERE user_id = $1',
      [req.user.id]
    );

    const seller = sellerResult.rows[0];

    if (!seller) {
      return res.status(404).json({ error: 'Seller record not found.' });
    }
    if (seller.verification_status === 'approved') {
      return res.status(409).json({ error: 'Your account is already verified.' });
    }
    if (seller.verification_status === 'rejected') {
      return res.status(409).json({ error: 'Your application was rejected. Contact support to appeal.' });
    }

    const updateResult = await pool.query(
      'UPDATE sellers SET student_id_image_path = $1, updated_at = NOW() WHERE user_id = $2 RETURNING seller_id, verification_status',
      [filePath, req.user.id]
    );

    const result = updateResult.rows[0];

    return res.status(200).json({
      message: 'Identification uploaded successfully. Your application is under admin review.',
      seller: { seller_id: result.seller_id, verification_status: result.verification_status },
    });
  } catch (err) {
    console.error('[uploadStudentId]', err);
    return res.status(500).json({ error: 'Upload failed.' });
  }
};
