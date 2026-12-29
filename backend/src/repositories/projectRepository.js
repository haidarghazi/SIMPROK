const db = require('../config/db');
const { insertRow, updateRow, transaction } = require('./helpers');

const FIELDS = ['id_klien', 'id_brief', 'nama_proyek', 'deskripsi', 'jenis_layanan', 'status', 'tanggal_mulai', 'tenggat', 'nilai_kontrak'];
// progres dihitung dari tugas yang selesai, tidak disimpan.
const SELECT = `
  SELECT p.*, k.nama_klien, k.nama_instansi,
         COALESCE(t.total, 0)::int AS total_tugas,
         COALESCE(t.selesai, 0)::int AS tugas_selesai,
         COALESCE(ROUND(100.0 * t.selesai / NULLIF(t.total, 0)), 0)::int AS progres
  FROM proyek p
  JOIN klien k ON k.id_klien = p.id_klien
  LEFT JOIN (
    SELECT id_proyek, COUNT(*) AS total, COUNT(*) FILTER (WHERE status = 'selesai') AS selesai
    FROM tugas GROUP BY id_proyek
  ) t ON t.id_proyek = p.id_proyek`;

async function findAll({ id_klien, status, search } = {}) {
  const result = await db.query(
    `${SELECT}
     WHERE ($1::int IS NULL OR p.id_klien = $1)
       AND ($2::text IS NULL OR p.status = $2)
       AND ($3::text IS NULL OR p.nama_proyek ILIKE '%' || $3 || '%')
     ORDER BY p.id_proyek DESC`,
    [id_klien ?? null, status ?? null, search ?? null]
  );
  return result.rows;
}

async function findById(id) {
  const result = await db.query(`${SELECT} WHERE p.id_proyek = $1`, [id]);
  return result.rows[0] || null;
}

async function findTeam(id) {
  const result = await db.query(
    `SELECT DISTINCT a.id_anggota, u.nama, a.posisi
     FROM tugas t
     JOIN anggota_tim a ON a.id_anggota = t.id_anggota
     JOIN pengguna u ON u.id_pengguna = a.id_pengguna
     WHERE t.id_proyek = $1 ORDER BY u.nama`,
    [id]
  );
  return result.rows;
}

async function findStoredFiles(id) {
  const result = await db.query('SELECT nama_simpan FROM aset_klien WHERE id_proyek = $1', [id]);
  return result.rows.map((row) => row.nama_simpan);
}

async function clientExists(idKlien) {
  const result = await db.query('SELECT 1 FROM klien WHERE id_klien = $1', [idKlien]);
  return result.rowCount > 0;
}

async function listClientOptions() {
  const result = await db.query(
    'SELECT id_klien, nama_klien, nama_instansi FROM klien WHERE status_aktif ORDER BY nama_klien'
  );
  return result.rows;
}

const create = (data) => insertRow(db, 'proyek', data, FIELDS);
const update = (id, data) => updateRow(db, 'proyek', 'id_proyek', id, data, FIELDS);
const remove = (id) => db.query('DELETE FROM proyek WHERE id_proyek = $1', [id]);

async function approve(id, { catatan, nama_pengguna } = {}) {
  const approved = await transaction(async (client) => {
    const result = await client.query(
      `UPDATE proyek
       SET status = 'disetujui'
       WHERE id_proyek = $1 AND status = 'menunggu_persetujuan'
       RETURNING id_proyek, nama_proyek`,
      [id]
    );
    if (result.rowCount === 0) return null;

    const projectName = result.rows[0].nama_proyek;
    const noteSuffix = catatan ? ` Catatan: ${catatan}` : '';
    await client.query(
      `INSERT INTO notifikasi (id_pengguna, id_proyek, tipe, pesan)
       SELECT u.id_pengguna, $1, 'persetujuan_proyek', $2
       FROM pengguna u
       WHERE u.status_aktif AND (u.role = 'admin' OR u.id_pengguna IN (
         SELECT a.id_pengguna FROM tugas t JOIN anggota_tim a ON a.id_anggota = t.id_anggota
         WHERE t.id_proyek = $1
       ))`,
      [id, `Hasil akhir proyek "${projectName}" disetujui oleh ${nama_pengguna || 'klien'}.${noteSuffix}`]
    );
    return result.rows[0];
  });
  return approved ? findById(id) : null;
}

module.exports = { findAll, findById, findTeam, findStoredFiles, clientExists, listClientOptions, create, update, remove, approve };
