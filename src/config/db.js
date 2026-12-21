const { Pool } = require('pg');

// Render's managed database requires SSL; local PostgreSQL usually does not.
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production'
    ? { rejectUnauthorized: false }
    : false
});

// Keep one shared pool so route handlers reuse connections instead of opening
// a new database connection for every request.
pool.on('error', (error) => {
  console.error('Unexpected PostgreSQL pool error:', error);
});

module.exports = {
  query: (text, params) => pool.query(text, params),
  pool
};