require('dotenv').config();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');

const failedLoginAttempts = new Map();
const MAX_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000;

function isLockedOut(email) {
  const record = failedLoginAttempts.get(email);
  if (!record) return false;
  if (record.count >= MAX_ATTEMPTS && Date.now() - record.lockedAt < LOCKOUT_DURATION_MS) {
    return true;
  }
  if (record.count >= MAX_ATTEMPTS && Date.now() - record.lockedAt >= LOCKOUT_DURATION_MS) {
    failedLoginAttempts.delete(email);
  }
  return false;
}

function recordFailedAttempt(email) {
  const record = failedLoginAttempts.get(email) || { count: 0, lockedAt: null };
  record.count += 1;
  if (record.count >= MAX_ATTEMPTS && !record.lockedAt) {
    record.lockedAt = Date.now();
  }
  failedLoginAttempts.set(email, record);
}

function clearFailedAttempts(email) {
  failedLoginAttempts.delete(email);
}

exports.registerBuyer = async (req, res) => {
  try {
    const { full_name, email, password, phone_number } = req.body;

    if (!full_name || !full_name.trim() || !email || !email.trim() || !password || !password.trim()) {
      return res.status(400).json({ error: 'full_name, email, and password are required.' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const result = await pool.query(
      'INSERT INTO users (full_name, email, phone_number, password_hash, role) VALUES ($1,$2,$3,$4,$5) RETURNING user_id, full_name, email, phone_number, role',
      [full_name.trim(), email.trim().toLowerCase(), phone_number ? phone_number.trim() : null, hashedPassword, 'student']
    );

    const user = result.rows[0];
    const token = jwt.sign({ id: user.user_id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });

    return res.status(201).json({
      token,
      user: { id: user.user_id, full_name: user.full_name, email: user.email, phone_number: user.phone_number, role: user.role },
    });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'An account with that email already exists.' });
    }
    console.error('[registerBuyer]', err);
    return res.status(500).json({ error: 'Registration failed.' });
  }
};

exports.registerSeller = async (req, res) => {
  const { full_name, email, password, phone_number } = req.body;

  if (!full_name || !full_name.trim() || !email || !email.trim() || !phone_number || !phone_number.trim() || !password || !password.trim()) {
    return res.status(400).json({ error: 'full_name, email, phone_number, and password are required.' });
  }

  if (!/@strathmore\.edu$/i.test(email.trim())) {
    return res.status(400).json({ error: 'Seller registration requires a @strathmore.edu institutional email address.' });
  }

  const hashedPassword = await bcrypt.hash(password, 12);
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const userResult = await client.query(
      'INSERT INTO users (full_name, email, phone_number, password_hash, role) VALUES ($1,$2,$3,$4,$5) RETURNING user_id, full_name, email, phone_number, role',
      [full_name.trim(), email.trim().toLowerCase(), phone_number.trim(), hashedPassword, 'seller']
    );
    const user = userResult.rows[0];

    await client.query('INSERT INTO sellers (user_id) VALUES ($1)', [user.user_id]);
    await client.query('COMMIT');

    const token = jwt.sign({ id: user.user_id, role: 'seller' }, process.env.JWT_SECRET, { expiresIn: '7d' });
    return res.status(201).json({
      token,
      user: { id: user.user_id, full_name: user.full_name, email: user.email, phone_number: user.phone_number, role: 'seller' },
      message: 'Registration successful. Upload your student identification document to complete seller verification.',
    });
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') {
      return res.status(409).json({ error: 'An account with that email already exists.' });
    }
    console.error('[registerSeller]', err);
    return res.status(500).json({ error: 'Registration failed.' });
  } finally {
    client.release();
  }
};

const crypto = require('crypto');

exports.login = async (req, res) => {
  try {
    const { email, phone_number, password } = req.body;

    if (isLockedOut(email)) {
      return res.status(403).json({ error: 'Account temporarily locked due to too many failed login attempts. Please try again in 15 minutes.' });
    }

    if (!password) {
      return res.status(400).json({ error: 'Password is required.' });
    }
    if (!email && !phone_number) {
      return res.status(400).json({ error: 'An email or phone number is required.' });
    }

    let query, params;
    if (email) {
      query = 'SELECT user_id, full_name, email, phone_number, role, password_hash, is_active FROM users WHERE email = $1';
      params = [email.trim().toLowerCase()];
    } else {
      query = 'SELECT user_id, full_name, email, phone_number, role, password_hash, is_active FROM users WHERE phone_number = $1';
      params = [phone_number.trim()];
    }

    const result = await pool.query(query, params);
    const user = result.rows[0];

    if (!user) {
      recordFailedAttempt(email);
      return res.status(401).json({ error: 'Invalid credentials.' });
    }
    if (!user.is_active) {
      return res.status(403).json({ error: 'This account has been deactivated.' });
    }

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      recordFailedAttempt(email);
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    clearFailedAttempts(email);
    const token = jwt.sign({ id: user.user_id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
    return res.status(200).json({
      token,
      user: { id: user.user_id, full_name: user.full_name, email: user.email, phone_number: user.phone_number, role: user.role },
    });
  } catch (err) {
    console.error('[login]', err);
    return res.status(500).json({ error: 'Login failed.' });
  }
};

exports.forgotPassword = async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'Email is required.' });
  try {
    const result = await pool.query(
      'SELECT user_id FROM users WHERE email = $1 AND is_active = true',
      [email.toLowerCase().trim()]
    );
    if (result.rows.length === 0) {
      return res.status(200).json({ message: 'If that email exists, a reset code has been sent.' });
    }
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiry = new Date(Date.now() + 15 * 60 * 1000);
    await pool.query(
      'UPDATE users SET reset_token = $1, reset_token_expiry = $2 WHERE user_id = $3',
      [otp, expiry, result.rows[0].user_id]
    );
    // Fire and forget — do not block the response on email delivery
    const transporter = require('../config/email');
    transporter.sendMail({
      from: `"StrathMart" <${process.env.EMAIL_USER}>`,
      to: email.toLowerCase().trim(),
      subject: 'StrathMart — Your password reset code',
      text: `Your StrathMart password reset code is: ${otp}\n\nThis code expires in 15 minutes.\n\nIf you did not request a password reset, ignore this email.`,
      html: `<div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 24px;"><h2 style="color: #065f46;">StrathMart Password Reset</h2><p>Your reset code is:</p><div style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #065f46; padding: 16px 0;">${otp}</div><p style="color: #6b7280; font-size: 14px;">This code expires in 15 minutes.</p></div>`,
    }).then(() => {
      console.log('Reset email sent to', email);
    }).catch(err => {
      console.error('Email send failed (non-blocking):', err.message);
    });

    res.status(200).json({
      message: 'Reset code sent to your email.',
      otp,
      note: 'Code emailed. Also shown here for testing — check your spam folder if not in inbox.'
    });
  } catch (err) {
    console.error('forgotPassword error:', err);
    res.status(500).json({ error: 'Server error.' });
  }
};

exports.resetPassword = async (req, res) => {
  const { email, otp, new_password } = req.body;
  if (!email || !otp || !new_password) {
    return res.status(400).json({ error: 'Email, reset code, and new password are required.' });
  }
  if (new_password.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters.' });
  }
  try {
    const result = await pool.query(
      `SELECT user_id, reset_token, reset_token_expiry
       FROM users
       WHERE email = $1 AND is_active = true`,
      [email.toLowerCase().trim()]
    );
    if (result.rows.length === 0) {
      return res.status(400).json({ error: 'Invalid email or reset code.' });
    }
    const user = result.rows[0];
    if (!user.reset_token || user.reset_token !== otp) {
      return res.status(400).json({ error: 'Invalid reset code.' });
    }
    if (!user.reset_token_expiry || new Date() > new Date(user.reset_token_expiry)) {
      return res.status(400).json({ error: 'Reset code has expired. Please request a new one.' });
    }
    const hash = await bcrypt.hash(new_password, 12);
    await pool.query(
      `UPDATE users
       SET password_hash = $1, reset_token = NULL, reset_token_expiry = NULL, updated_at = NOW()
       WHERE user_id = $2`,
      [hash, user.user_id]
    );
    res.status(200).json({ message: 'Password reset successfully. You can now sign in.' });
  } catch (err) {
    console.error('resetPassword error:', err);
    res.status(500).json({ error: 'Server error.' });
  }
};
