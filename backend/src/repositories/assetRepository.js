const db = require('../config/db');
const { insertRow, updateRow } = require('./helpers');

const FIELDS = ['id_proyek', 'id_pengunggah', 'nama_berkas', 'nama_simpan', 'jenis_aset', 'ekstensi', 'ukuran_berkas', 'catatan', 'status'];

async function findByProject(idProyek) {
  const result = await db.query('SELECT * FROM aset_klien WHERE id_proyek = $1 ORDER BY id_aset DESC', [idProyek]);
  return result.rows;
}

async function findById(id) {
  const result = await db.query('SELECT * FROM aset_klien WHERE id_aset = $1', [id]);
  return result.rows[0] || null;
}

const create = (data) => insertRow(db, 'aset_klien', data, FIELDS);
const update = (id, data) => updateRow(db, 'aset_klien', 'id_aset', id, data, FIELDS);
const remove = (id) => db.query('DELETE FROM aset_klien WHERE id_aset = $1', [id]);

module.exports = { findByProject, findById, create, update, remove };
