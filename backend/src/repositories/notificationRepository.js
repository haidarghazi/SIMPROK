
const db = require('../config/db');

async function findByUser(idPengguna) {
  const result = await db.query(
    `SELECT
       n.*,
       p.nama_proyek
     FROM notifikasi n
     LEFT JOIN proyek p ON p.id_proyek = n.id_proyek
     WHERE n.id_pengguna = $1
     ORDER BY n.id_notifikasi DESC
     LIMIT 50`,
    [idPengguna]
  );

  return result.rows;
}

async function findClientUserId(idKlien) {
  const result = await db.query(
    `SELECT id_pengguna
     FROM klien
     WHERE id_klien = $1
       AND id_pengguna IS NOT NULL`,
    [idKlien]
  );

  return result.rows[0]?.id_pengguna ?? null;
}

async function create(data) {
  if (!data.id_pengguna) {
    throw new Error('Akun pengguna klien belum terhubung.');
  }

  const result = await db.query(
    `INSERT INTO notifikasi (
       id_pengguna,
       id_proyek,
       tipe,
       pesan
     )
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [
      data.id_pengguna,
      data.id_proyek ?? null,
      data.tipe,
      data.pesan,
    ]
  );

  return result.rows[0];
}

async function markAsRead(idNotifikasi, idPengguna) {
  const result = await db.query(
    `UPDATE notifikasi
     SET dibaca = TRUE
     WHERE id_notifikasi = $1
       AND id_pengguna = $2
     RETURNING *`,
    [idNotifikasi, idPengguna]
  );

  return result.rows[0] ?? null;
}

async function notifyAdmins({ id_proyek = null, tipe, pesan }) {
  const result = await db.query(
    `INSERT INTO notifikasi (id_pengguna, id_proyek, tipe, pesan)
     SELECT u.id_pengguna, $1, $2, $3
     FROM pengguna u
     WHERE u.status_aktif = TRUE
       AND u.role = 'admin'
     RETURNING *`,
    [id_proyek, tipe, pesan]
  );

  return result.rows;
}

module.exports = {
  findByUser,
  findClientUserId,
  create,
  markAsRead,
  notifyAdmins,
};
