require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const testConnection = async () => {
  let client;
  try {
    client = await pool.connect();
    const result = await client.query('SELECT NOW() AS current_time');
    console.log(`[DB] PostgreSQL connected. Server time: ${result.rows[0].current_time}`);
  } catch (error) {
    console.error('[DB] Connection failed:', error.message);
    process.exit(1);
  } finally {
    if (client) client.release();
  }
};

module.exports = { pool, testConnection };
