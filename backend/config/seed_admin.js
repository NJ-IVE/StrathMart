require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

const { Pool } = require('pg');
const bcrypt   = require('bcryptjs');

const ADMIN_EMAIL = 'admin@strathmore.edu';
const SALT_ROUNDS = 12;

async function seedAdmin() {
    const pool = new Pool({ connectionString: process.env.DATABASE_URL });

    try {
        const rawPassword = process.env.ADMIN_PASSWORD;
        if (!rawPassword) {
            throw new Error('ADMIN_PASSWORD is not defined in the .env file.');
        }

        const passwordHash = await bcrypt.hash(rawPassword, SALT_ROUNDS);

        const query = `
            INSERT INTO users (full_name, email, password_hash, phone_number, role)
            VALUES ($1, $2, $3, $4, 'admin')
            ON CONFLICT (email) DO NOTHING;
        `;

        const values = [
            'StrathMart Administrator',
            ADMIN_EMAIL,
            passwordHash,
            '+254700000000',
        ];

        const result = await pool.query(query, values);

        if (result.rowCount === 0) {
            console.log(`Admin account already exists for ${ADMIN_EMAIL}. No changes made.`);
        } else {
            console.log(`Admin account seeded successfully for ${ADMIN_EMAIL}.`);
        }
    } catch (err) {
        console.error('Seeding failed:', err.message);
        process.exitCode = 1;
    } finally {
        await pool.end();
    }
}

seedAdmin();
