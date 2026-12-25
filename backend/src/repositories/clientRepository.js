const { query } = require('../config/db');

async function findAll({ kategori, search, statusAktif } = {}) {
  const conditions = [];
  const params = [];

  if (kategori) {
    params.push(kategori);
    conditions.push(`k.kategori_klien = $${params.length}`);
  }

  if (typeof statusAktif === 'boolean') {
    params.push(statusAktif);
    conditions.push(`k.status_aktif = $${params.length}`);
  }

  if (search) {
    params.push(`%${search}%`);
    conditions.push(
      `(LOWER(k.nama_klien) LIKE LOWER($${params.length}) OR LOWER(COALESCE(k.nama_instansi, '')) LIKE LOWER($${params.length}) OR LOWER(COALESCE(k.email_kontak, '')) LIKE LOWER($${params.length}))`
    );
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const result = await query(
    `SELECT
       k.*,
       p.email AS email_akun,
       p.status_aktif AS status_akun
     FROM klien k
     LEFT JOIN pengguna p ON p.id_pengguna = k.id_pengguna
     ${whereClause}
     ORDER BY k.dibuat_pada DESC`,
    params
  );
  return result.rows;
}

async function findById(idKlien) {
  const result = await query(
    `SELECT
       k.*,
       p.email AS email_akun,
       p.status_aktif AS status_akun
     FROM klien k
     LEFT JOIN pengguna p ON p.id_pengguna = k.id_pengguna
     WHERE k.id_klien = $1
     LIMIT 1`,
    [idKlien]
  );
  return result.rows[0] || null;
}

/**
 * Mengambil riwayat proyek klien (UC-03).
 * Aman dijalankan sebelum modul Proyek (Zikra) membuat tabel `proyek`.
 */
async function findProjectHistoryByClientId(idKlien) {
  const tableCheck = await query(
    `SELECT EXISTS (
       SELECT 1
       FROM information_schema.tables
       WHERE table_schema = 'public' AND table_name = 'proyek'
     ) AS exists`
  );

  if (!tableCheck.rows[0]?.exists) {
    return [];
  }

  const result = await query(
    `SELECT *
     FROM proyek
     WHERE id_klien = $1
     ORDER BY id_proyek DESC`,
    [idKlien]
  );
  return result.rows;
}

async function createClient(data) {
  const result = await query(
    `INSERT INTO klien (
       id_pengguna, nama_klien, nama_instansi, kategori_klien,
       email_kontak, no_hp, alamat, catatan, status_aktif
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING *`,
    [
      data.id_pengguna ?? null,
      data.nama_klien,
      data.nama_instansi ?? null,
      data.kategori_klien,
      data.email_kontak ?? null,
      data.no_hp,
      data.alamat ?? null,
      data.catatan ?? null,
      data.status_aktif ?? true,
    ]
  );
  return result.rows[0];
}

async function updateClient(idKlien, updates) {
  const allowedFields = [
    'id_pengguna',
    'nama_klien',
    'nama_instansi',
    'kategori_klien',
    'email_kontak',
    'no_hp',
    'alamat',
    'catatan',
    'status_aktif',
  ];

  const sets = [];
  const params = [];

  for (const field of allowedFields) {
    if (Object.prototype.hasOwnProperty.call(updates, field)) {
      params.push(updates[field]);
      sets.push(`${field} = $${params.length}`);
    }
  }

  if (sets.length === 0) {
    return findById(idKlien);
  }

  params.push(idKlien);
  const result = await query(
    `UPDATE klien
     SET ${sets.join(', ')}
     WHERE id_klien = $${params.length}
     RETURNING *`,
    params
  );
  return result.rows[0] || null;
}

module.exports = {
  findAll,
  findById,
  findProjectHistoryByClientId,
  createClient,
  updateClient,
};
