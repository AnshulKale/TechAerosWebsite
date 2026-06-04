/**
 * backfillSalesStats.js
 *
 * One-time script to backfill stats.sales on MongoDB product documents
 * from completed orders stored in PostgreSQL.
 *
 * Run from the backend folder:
 *   node scripts/backfillSalesStats.js
 */

import 'dotenv/config';
import pg from 'pg';
import mongoose from 'mongoose';
import Product from '../src/models/productModel.js';

const { Pool } = pg;

async function run() {
  // Connect to PostgreSQL
  const pool = new Pool({ connectionString: process.env.POSTGRES_URI });

  // Connect to MongoDB
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB and PostgreSQL.');

  // Count completed sales per product from PostgreSQL
  const { rows } = await pool.query(`
    SELECT oi.mongo_product_id, COUNT(*) AS sale_count
    FROM order_items oi
    JOIN orders o ON oi.order_id = o.id
    WHERE o.order_status = 'completed'
    GROUP BY oi.mongo_product_id
  `);

  console.log(`Found ${rows.length} products with completed sales.`);

  let updated = 0;
  for (const row of rows) {
    const result = await Product.updateOne(
      { _id: row.mongo_product_id },
      { $set: { 'stats.sales': parseInt(row.sale_count, 10) } }
    );
    if (result.modifiedCount > 0) {
      console.log(`  ✓ Product ${row.mongo_product_id} → ${row.sale_count} sale(s)`);
      updated++;
    } else {
      console.log(`  ⚠ Product ${row.mongo_product_id} not found in MongoDB (skipped)`);
    }
  }

  console.log(`\nDone. Updated ${updated} product(s).`);

  await pool.end();
  await mongoose.disconnect();
}

run().catch(err => {
  console.error('Backfill failed:', err);
  process.exit(1);
});
