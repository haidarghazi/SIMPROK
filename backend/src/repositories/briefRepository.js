const db = require('../config/db');
const { insertRow, updateRow } = require('./helpers');

const FIELDS = ['id_klien', 'judul', 'jenis_layanan', 'kebutuhan', 'target', 'lingkup', 'anggaran', 'deadline', 'dibuat_oleh'];
const SELECT = `
  SELECT b.*, k.nama_klien, k.nama_instansi, pr.id_proyek
  FROM brief_proyek b
  JOIN klien k ON k.id_klien = b.id_klien
  LEFT JOIN proyek pr ON pr.id_brief = b.id_brief`;

async function findAll({ id_klien, search } = {}) {
  const result = await db.query(
    `${SELECT}
     WHERE ($1::int IS NULL OR b.id_klien = $1)
       AND ($2::text IS NULL OR b.judul ILIKE '%' || $2 || '%')
     ORDER BY b.id_brief DESC`,
    [id_klien ?? null, search ?? null]
  );
  return result.rows;
}

async function findById(id) {
  const result = await db.query(`${SELECT} WHERE b.id_brief = $1`, [id]);
  return result.rows[0] || null;
}

const create = (data) => insertRow(db, 'brief_proyek', data, FIELDS);
const update = (id, data) => updateRow(db, 'brief_proyek', 'id_brief', id, data, FIELDS);
const remove = (id) => db.query('DELETE FROM brief_proyek WHERE id_brief = $1', [id]);

module.exports = { findAll, findById, create, update, remove };
