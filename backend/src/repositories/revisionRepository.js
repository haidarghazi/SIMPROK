const db = require('../config/db');
const { insertRow, transaction } = require('./helpers');

const SELECT = `
  SELECT r.*, u.nama AS nama_pemohon
  FROM revisi r LEFT JOIN pengguna u ON u.id_pengguna = r.id_pemohon`;
const HISTORY = `
  SELECT h.*, r.nomor_revisi, r.judul, u.nama AS nama_pengubah, u.role AS role_pengubah
  FROM revisi_riwayat h
  JOIN revisi r ON r.id_revisi = h.id_revisi
  LEFT JOIN pengguna u ON u.id_pengguna = h.id_pengubah`;

async function findByProject(idProyek, { status } = {}) {
  const result = await db.query(
    `${SELECT} WHERE r.id_proyek = $1 AND ($2::text IS NULL OR r.status = $2) ORDER BY r.nomor_revisi DESC`,
    [idProyek, status ?? null]
  );
  return result.rows;
}

async function findById(id) {
  const result = await db.query(`${SELECT} WHERE r.id_revisi = $1`, [id]);
  return result.rows[0] || null;
}

async function findHistory(idRevisi) {
  const result = await db.query(`${HISTORY} WHERE h.id_revisi = $1 ORDER BY h.id_riwayat`, [idRevisi]);
  return result.rows;
}

async function findProjectHistory(idProyek) {
  const result = await db.query(`${HISTORY} WHERE r.id_proyek = $1 ORDER BY h.id_riwayat DESC`, [idProyek]);
  return result.rows;
}

/** Menyimpan revisi, riwayat awal, dan notifikasi tim dalam satu transaksi (UC-08). */
async function create(data) {
  const id = await transaction(async (client) => {
    // Kunci baris proyek agar nomor_revisi tidak ganda saat pengajuan bersamaan.
    await client.query('SELECT 1 FROM proyek WHERE id_proyek = $1 FOR UPDATE', [data.id_proyek]);
    const next = await client.query(
      'SELECT COALESCE(MAX(nomor_revisi), 0) + 1 AS nomor FROM revisi WHERE id_proyek = $1',
      [data.id_proyek]
    );
    const row = await insertRow(client, 'revisi', { ...data, nomor_revisi: next.rows[0].nomor }, [
      'id_proyek', 'nomor_revisi', 'judul', 'deskripsi', 'layar_terkait', 'id_pemohon',
    ]);
    await insertRow(client, 'revisi_riwayat', { id_revisi: row.id_revisi, status_baru: 'baru', id_pengubah: data.id_pemohon }, [
      'id_revisi', 'status_baru', 'id_pengubah',
    ]);
    await client.query(
      `INSERT INTO notifikasi (id_pengguna, id_proyek, tipe, pesan)
       SELECT u.id_pengguna, $1, 'revisi_baru', $2 FROM pengguna u
       WHERE u.status_aktif AND (u.role = 'admin' OR u.id_pengguna IN (
         SELECT a.id_pengguna FROM tugas t JOIN anggota_tim a ON a.id_anggota = t.id_anggota
         WHERE t.id_proyek = $1))`,
      [data.id_proyek, `Revisi baru: ${data.judul}`]
    );
    return row.id_revisi;
  });
  return findById(id);
}

/** Mengembalikan null bila status sudah diubah pihak lain sejak dibaca. */
async function updateStatus(id, { from, to, tenggat, catatan, id_pengubah }) {
  const changed = await transaction(async (client) => {
    const result = await client.query(
      `UPDATE revisi SET status = $1, tenggat = COALESCE($2, tenggat)
       WHERE id_revisi = $3 AND status = $4`,
      [to, tenggat ?? null, id, from]
    );
    if (result.rowCount === 0) return false;
    await insertRow(client, 'revisi_riwayat', { id_revisi: id, status_lama: from, status_baru: to, id_pengubah, catatan }, [
      'id_revisi', 'status_lama', 'status_baru', 'id_pengubah', 'catatan',
    ]);
    const rev = await client.query(
      `SELECT r.id_proyek, r.nomor_revisi, r.judul, k.id_pengguna AS id_klien_pengguna
       FROM revisi r
       JOIN proyek p ON p.id_proyek = r.id_proyek
       JOIN klien k ON k.id_klien = p.id_klien
       WHERE r.id_revisi = $1`,
      [id]
    );
    const info = rev.rows[0];
    if (info?.id_klien_pengguna) {
      await client.query(
        `INSERT INTO notifikasi (id_pengguna, id_proyek, tipe, pesan)
         VALUES ($1, $2, 'revisi_status', $3)`,
        [
          info.id_klien_pengguna,
          info.id_proyek,
          `Status revisi #${info.nomor_revisi} (${info.judul}) diperbarui menjadi "${to}".`,
        ]
      );
    }
    return true;
  });
  return changed ? findById(id) : null;
}

module.exports = { findByProject, findById, findHistory, findProjectHistory, create, updateStatus };
