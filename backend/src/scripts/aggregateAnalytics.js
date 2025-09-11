import 'dotenv/config';
import pool from '../config/db_sql.js';

const aggregateHourlyStats = async () => {
  console.log('📈 Starting hourly analytics aggregation for PostgreSQL...');
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const eventsResult = await client.query(`
      SELECT 
        type, 
        product_id, 
        store_id, 
        DATE_TRUNC('day', created_at) as date, 
        COUNT(*) as total_count,
        COUNT(DISTINCT visitor_id) as unique_count
      FROM analytics_events 
      WHERE created_at >= NOW() - INTERVAL '1 hour'
      GROUP BY type, product_id, store_id, DATE_TRUNC('day', created_at);
    `);

    const events = eventsResult.rows;

    if (events.length === 0) {
      console.log('No new events to process in the last hour.');
      await client.query('COMMIT');
      return;
    }

    console.log(`Found ${events.length} event groups to process...`);

    for (const event of events) {
      const { type, product_id, store_id, date, total_count, unique_count } = event;
      
      // Correctly map event types to their database columns
      let totalColumn, uniqueColumn;
      if (type === 'impression') {
        totalColumn = 'impression_count';
        uniqueColumn = 'unique_impression_count';
      } else if (type === 'view') {
        totalColumn = 'view_count';
        uniqueColumn = 'unique_view_count';
      } else if (type === 'sale') {
        totalColumn = 'sales_count';
        uniqueColumn = 'unique_sales_count';
      } else {
        continue; // Skip any unknown event types
      }

      // This UPSERT query now correctly targets all the right columns
      await client.query(`
        INSERT INTO daily_product_stats (date, product_id, store_id, ${totalColumn}, ${uniqueColumn})
        VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT (date, product_id) 
        DO UPDATE SET 
          ${totalColumn} = daily_product_stats.${totalColumn} + EXCLUDED.${totalColumn},
          ${uniqueColumn} = daily_product_stats.${uniqueColumn} + EXCLUDED.${uniqueColumn};
      `, [date, product_id, store_id, total_count, unique_count]);
    }

    const deleteResult = await client.query(`
      DELETE FROM analytics_events 
      WHERE created_at >= NOW() - INTERVAL '1 hour'
    `);

    await client.query('COMMIT');
    
    console.log(`✅ Aggregated ${events.length} event groups.`);
    console.log(`🧹 Cleaned up ${deleteResult.rowCount} raw event documents.`);

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ An error occurred during aggregation, transaction rolled back:', error);
  } finally {
    client.release();
    console.log('🔌 Released PostgreSQL client.');
    await pool.end();
  }
};

aggregateHourlyStats();