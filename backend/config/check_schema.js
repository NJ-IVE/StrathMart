require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const { Client } = require('pg');

const client = new Client({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

(async () => {
  try {
    await client.connect();

    const result = await client.query(`
      SELECT table_name, column_name, data_type, is_nullable, column_default
      FROM information_schema.columns
      WHERE table_name IN ('listings','chat_messages','transactions','ratings','deposit_records')
        AND table_schema = 'public'
      ORDER BY table_name, ordinal_position
    `);

    let currentTable = null;
    for (const row of result.rows) {
      if (row.table_name !== currentTable) {
        currentTable = row.table_name;
        console.log(`\n--- ${currentTable} ---`);
      }
      console.log(`  ${row.column_name} | ${row.data_type} | nullable: ${row.is_nullable} | default: ${row.column_default}`);
    }
  } catch (err) {
    console.error('[check_schema] Error:', err.message);
    process.exitCode = 1;
  } finally {
    await client.end();
  }
})();
