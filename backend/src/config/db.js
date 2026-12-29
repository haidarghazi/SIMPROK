const { Pool, types } = require('pg');
const env = require('./env');

// DATE dikembalikan apa adanya (YYYY-MM-DD) agar tidak bergeser karena zona waktu; NUMERIC sebagai angka.
types.setTypeParser(1082, (value) => value);
types.setTypeParser(1700, Number);

const poolConfig = env.databaseUrl
  ? { connectionString: env.databaseUrl }
  : {
      host: env.pg.host,
      port: env.pg.port,
      database: env.pg.database,
      user: env.pg.user,
      password: env.pg.password,
    };

const pool = new Pool(poolConfig);

pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL pool error:', err.message);
});

async function query(text, params) {
  return pool.query(text, params);
}

async function checkDatabaseConnection() {
  const result = await pool.query('SELECT NOW() AS current_time');
  return result.rows[0];
}

module.exports = {
  pool,
  query,
  checkDatabaseConnection,
};
