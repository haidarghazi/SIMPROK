const db = require('../config/db');
const { insertRow } = require('./helpers');

const SELECT = `
  SELECT d.*, u.nama AS nama_pengirim, u.role AS role_pengirim
  FROM diskusi d JOIN pengguna u ON u.id_pengguna = d.id_pengirim`;

// after_id dipakai untuk polling pesan baru.
async function findByProject(idProyek, { topik, after_id, limit }) {
  const result = await db.query(
    `SELECT * FROM (
       ${SELECT}
       WHERE d.id_proyek = $1
         AND ($2::text IS NULL OR d.topik = $2)
         AND ($3::int IS NULL OR d.id_pesan > $3)
       ORDER BY CASE WHEN $3::int IS NULL THEN -d.id_pesan ELSE d.id_pesan END
       LIMIT $4
     ) x ORDER BY id_pesan`,
    [idProyek, topik ?? null, after_id ?? null, limit]
  );
  return result.rows;
}

async function findById(id) {
  const result = await db.query(`${SELECT} WHERE d.id_pesan = $1`, [id]);
  return result.rows[0] || null;
}

async function create(data) {
  const row = await insertRow(db, 'diskusi', data, ['id_proyek', 'id_pengirim', 'topik', 'isi']);
  return findById(row.id_pesan);
}

const remove = (id) => db.query('DELETE FROM diskusi WHERE id_pesan = $1', [id]);

module.exports = { findByProject, findById, create, remove };
