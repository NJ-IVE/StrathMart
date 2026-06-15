require('dotenv').config();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');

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

exports.login = async (req, res) => {
  try {
    const { email, phone_number, password } = req.body;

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
      return res.status(401).json({ error: 'Invalid credentials.' });
    }
    if (!user.is_active) {
      return res.status(403).json({ error: 'This account has been deactivated.' });
    }

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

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
