// backend/src/config/db_sql.js
import pg from 'pg';
const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.POSTGRES_URI,
});

if (process.env.NODE_ENV === 'production') {
  pool.on('connect', () => {
    console.log('🐘 Connected to PostgreSQL database.');
  });
}

// ─── Automatic schema migrations ──────────────────────────────────────────────
// Runs on every startup. Each statement uses IF NOT EXISTS / IF EXISTS so it is
// fully idempotent — harmless to run a hundred times.
const runMigrations = async () => {
  const client = await pool.connect();
  try {
    await client.query(`
      ALTER TABLE order_items
        ADD COLUMN IF NOT EXISTS license_type        VARCHAR(50),
        ADD COLUMN IF NOT EXISTS license_custom_text TEXT,
        ADD COLUMN IF NOT EXISTS has_downloaded      BOOLEAN DEFAULT FALSE;
    `);
    await client.query(`
      ALTER TABLE orders
        ADD COLUMN IF NOT EXISTS is_gifted            BOOLEAN DEFAULT FALSE,
        ADD COLUMN IF NOT EXISTS gifted_to_user_id    TEXT,
        ADD COLUMN IF NOT EXISTS gifted_to_username   TEXT,
        ADD COLUMN IF NOT EXISTS gifted_at            TIMESTAMPTZ,
        ADD COLUMN IF NOT EXISTS is_gift              BOOLEAN DEFAULT FALSE,
        ADD COLUMN IF NOT EXISTS gifted_from_user_id  TEXT,
        ADD COLUMN IF NOT EXISTS gifted_from_username TEXT;
    `);
    await client.query(`
      ALTER TABLE analytics_events
        ADD COLUMN IF NOT EXISTS country VARCHAR(2);
    `);
    console.log('[DB] Migrations OK');
  } catch (err) {
    // Log but don't crash the server — a migration warning should never kill
    // the entire API. The columns are optional for reads; new writes will fail
    // gracefully until the issue is fixed.
    console.error('[DB] Migration warning:', err.message);
  } finally {
    client.release();
  }
};

runMigrations();

export default pool;