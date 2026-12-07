import 'dotenv/config';
import pg from 'pg';

// Return NUMERIC columns as JS numbers instead of strings
pg.types.setTypeParser(1700, (v) => (v === null ? null : parseFloat(v)));

export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  connectionTimeoutMillis: 10000, // fail fast instead of hanging a deploy
  idleTimeoutMillis: 30000,
  max: 10,
});

export const query = (text, params) => pool.query(text, params);
