const db = require('../config/db');

async function getSummary() {
  const result = await db.query(`
    SELECT
      (SELECT COUNT(*) FROM proyek WHERE status = 'berjalan') AS proyek_aktif,
      (SELECT COUNT(*) FROM revisi WHERE status = 'baru') AS menunggu_review,
      (SELECT COALESCE(SUM(nominal), 0) FROM tagihan WHERE status <> 'lunas') AS tagihan_berjalan,
      (SELECT COUNT(*) FROM klien WHERE status_aktif = TRUE) AS klien_terdaftar
  `);

  return result.rows[0];
}

async function findPriorityProjects(limit = 5) {
  const result = await db.query(
    `SELECT
       p.id_proyek,
       p.nama_proyek,
       p.status,
       p.tenggat,
       p.nilai_kontrak,
       k.nama_instansi AS nama_klien
     FROM proyek p
     JOIN klien k ON k.id_klien = p.id_klien
     WHERE p.status = 'berjalan'
     ORDER BY p.tenggat ASC NULLS LAST, p.dibuat_pada DESC
     LIMIT $1`,
    [limit]
  );

  return result.rows;
}

async function findRecentActivities(limit = 10) {
  const result = await db.query(
    `SELECT
       n.id_notifikasi,
       n.tipe,
       n.pesan,
       n.dibaca,
       n.dibuat_pada,
       u.nama AS nama_pengguna,
       u.role,
       p.id_proyek,
       p.nama_proyek
     FROM notifikasi n
     JOIN pengguna u ON u.id_pengguna = n.id_pengguna
     LEFT JOIN proyek p ON p.id_proyek = n.id_proyek
     ORDER BY n.dibuat_pada DESC
     LIMIT $1`,
    [limit]
  );

  return result.rows;
}

module.exports = {
  getSummary,
  findPriorityProjects,
  findRecentActivities,
};


