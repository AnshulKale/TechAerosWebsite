/**
 * Migration: Add license snapshot columns to order_items
 *
 * Run once on the production database:
 *   node src/scripts/addLicenseColumns.js
 *
 * Safe to run multiple times — uses IF NOT EXISTS.
 *
 * After running this migration, all future purchases will store the
 * license tier and custom text at the moment of purchase.
 * Existing rows will have NULL in these columns, which the app
 * treats as 'standard' license.
 */

import dotenv from 'dotenv';
import pool from '../config/db_sql.js';

dotenv.config();

const run = async () => {
  const client = await pool.connect();
  try {
    console.log('[MIGRATION] Adding license columns to order_items...');

    await client.query(`
      ALTER TABLE order_items
        ADD COLUMN IF NOT EXISTS license_type        VARCHAR(50),
        ADD COLUMN IF NOT EXISTS license_custom_text TEXT;
    `);

    console.log('[MIGRATION] Done. Columns added (or already existed).');
    process.exit(0);
  } catch (err) {
    console.error('[MIGRATION] Failed:', err);
    process.exit(1);
  } finally {
    client.release();
  }
};

run();
