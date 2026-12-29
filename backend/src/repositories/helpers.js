const { pool } = require('../config/db');

// Nama kolom hanya berasal dari daftar `fields`, nilainya selalu lewat parameter.
function pickColumns(data, fields) {
  const columns = fields.filter((field) => data[field] !== undefined);
  return { columns, values: columns.map((field) => data[field]) };
}

async function insertRow(db, table, data, fields) {
  const { columns, values } = pickColumns(data, fields);
  const placeholders = columns.map((_, i) => `$${i + 1}`).join(', ');
  const result = await db.query(
    `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${placeholders}) RETURNING *`,
    values
  );
  return result.rows[0];
}

async function updateRow(db, table, idColumn, id, data, fields) {
  const { columns, values } = pickColumns(data, fields);
  const sets = columns.map((column, i) => `${column} = $${i + 1}`).join(', ');
  const result = await db.query(
    `UPDATE ${table} SET ${sets} WHERE ${idColumn} = $${columns.length + 1} RETURNING *`,
    [...values, id]
  );
  return result.rows[0] || null;
}

async function transaction(work) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { insertRow, updateRow, transaction };
