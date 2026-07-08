const { pool } = require('../config/db');
const bcrypt = require('bcryptjs');

async function getMe(req, res) {
  try {
    const result = await pool.query(
      'SELECT user_id, full_name, email, phone_number, role, created_at FROM users WHERE user_id = $1',
      [req.user.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'User not found.' });
    res.json({ user: result.rows[0] });
  } catch (err) {
    console.error('getMe error:', err);
    res.status(500).json({ error: 'Server error.' });
  }
}

async function updateMe(req, res) {
  const { full_name, phone_number, current_password, new_password } = req.body;
  try {
    if (new_password) {
      if (!current_password) {
        return res.status(400).json({ error: 'Current password is required to set a new password.' });
      }
      const userResult = await pool.query(
        'SELECT password_hash FROM users WHERE user_id = $1',
        [req.user.id]
      );
      if (userResult.rows.length === 0) return res.status(404).json({ error: 'User not found.' });
      const valid = await bcrypt.compare(current_password, userResult.rows[0].password_hash);
      if (!valid) return res.status(401).json({ error: 'Current password is incorrect.' });
      if (new_password.length < 6) {
        return res.status(400).json({ error: 'New password must be at least 6 characters.' });
      }
    }

    const updates = [];
    const values = [];
    let p = 1;

    if (full_name !== undefined && full_name.trim()) {
      updates.push(`full_name = $${p++}`);
      values.push(full_name.trim());
    }
    if (phone_number !== undefined) {
      updates.push(`phone_number = $${p++}`);
      values.push(phone_number.trim() || null);
    }
    if (new_password) {
      const hash = await bcrypt.hash(new_password, 12);
      updates.push(`password_hash = $${p++}`);
      values.push(hash);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update.' });
    }

    updates.push(`updated_at = NOW()`);
    values.push(req.user.id);

    const result = await pool.query(
      `UPDATE users SET ${updates.join(', ')} WHERE user_id = $${p} RETURNING user_id, full_name, email, phone_number, role`,
      values
    );

    if (new_password) {
      // Fire and forget — do not block the response on email delivery
      const transporter = require('../config/email');
      transporter.sendMail({
        from: `"StrathMart" <${process.env.EMAIL_USER}>`,
        to: result.rows[0].email,
        subject: 'Your StrathMart password was changed',
        text: `Hi ${result.rows[0].full_name},\n\nYour StrathMart account password was just changed.\n\nIf you did not make this change, please contact support immediately.`,
        html: `<div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 24px;"><h2 style="color: #065f46;">StrathMart Security Notice</h2><p>Your account password was just changed.</p><p style="color: #6b7280; font-size: 14px;">If you did not make this change, please contact support immediately.</p></div>`,
      }).then(() => {
        console.log('Password change notification sent to', result.rows[0].email);
      }).catch(err => {
        console.error('Password change email failed (non-blocking):', err.message);
      });
    }

    res.json({ message: 'Account updated successfully.', user: result.rows[0] });
  } catch (err) {
    console.error('updateMe error:', err);
    res.status(500).json({ error: 'Server error.' });
  }
}

async function deleteMe(req, res) {
  try {
    await pool.query(
      'UPDATE users SET is_active = false, updated_at = NOW() WHERE user_id = $1',
      [req.user.id]
    );
    res.json({ message: 'Account deactivated successfully.' });
  } catch (err) {
    console.error('deleteMe error:', err);
    res.status(500).json({ error: 'Server error.' });
  }
}

module.exports = { getMe, updateMe, deleteMe };
