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

export default pool;