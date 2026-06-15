require('dotenv').config();

const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const runSchema = async () => {
  try {
    const sql = fs.readFileSync(path.join(__dirname, 'init_schema.sql'), 'utf8');
    await pool.query(sql);
    console.log('[Schema] 7 tables initialised successfully.');
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
};

runSchema();
