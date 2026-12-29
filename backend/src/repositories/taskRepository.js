const db = require('../config/db');
const { insertRow, updateRow } = require('./helpers');

const FIELDS = ['id_proyek', 'id_anggota', 'judul', 'deskripsi', 'status', 'tenggat', 'selesai_pada'];
const SELECT = `
  SELECT t.*, u.nama AS nama_anggota
  FROM tugas t
  LEFT JOIN anggota_tim a ON a.id_anggota = t.id_anggota
  LEFT JOIN pengguna u ON u.id_pengguna = a.id_pengguna`;

async function findByProject(idProyek) {
  const result = await db.query(`${SELECT} WHERE t.id_proyek = $1 ORDER BY t.id_tugas`, [idProyek]);
  return result.rows;
}

async function findById(id) {
  const result = await db.query(`${SELECT} WHERE t.id_tugas = $1`, [id]);
  return result.rows[0] || null;
}

async function memberIsActive(idAnggota) {
  const result = await db.query(
    `SELECT 1 FROM anggota_tim a JOIN pengguna u ON u.id_pengguna = a.id_pengguna
     WHERE a.id_anggota = $1 AND u.status_aktif AND u.role = 'tim'`,
    [idAnggota]
  );
  return result.rowCount > 0;
}

async function listMembers() {
  const result = await db.query(
    `SELECT a.id_anggota, u.nama, a.posisi, a.spesialisasi
     FROM anggota_tim a JOIN pengguna u ON u.id_pengguna = a.id_pengguna
     WHERE u.status_aktif AND u.role = 'tim' ORDER BY u.nama`
  );
  return result.rows;
}

const create = (data) => insertRow(db, 'tugas', data, FIELDS);
const update = (id, data) => updateRow(db, 'tugas', 'id_tugas', id, data, FIELDS);
const remove = (id) => db.query('DELETE FROM tugas WHERE id_tugas = $1', [id]);

module.exports = { findByProject, findById, memberIsActive, listMembers, create, update, remove };
