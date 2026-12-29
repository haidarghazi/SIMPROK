
const db = require('../config/db');

async function getSummary() {
  const result = await db.query(`
    SELECT
      COUNT(*)::int AS total_tagihan,
      COALESCE(SUM(nominal), 0)::numeric AS total_nominal,
      COALESCE(SUM(nominal) FILTER (
        WHERE status = 'lunas'
      ), 0)::numeric AS total_lunas,
      COALESCE(SUM(nominal) FILTER (
        WHERE status IN ('belum_lunas', 'jatuh_tempo', 'verifikasi_bukti')
      ), 0)::numeric AS total_belum_lunas,
      COUNT(*) FILTER (
        WHERE status = 'belum_lunas'
      )::int AS jumlah_belum_lunas,
      COUNT(*) FILTER (
        WHERE status = 'jatuh_tempo'
      )::int AS jumlah_jatuh_tempo,
      COUNT(*) FILTER (
        WHERE status = 'verifikasi_bukti'
      )::int AS jumlah_menunggu_verifikasi
    FROM tagihan
  `);

  return result.rows[0];
}

async function getPaymentHistory() {
  const result = await db.query(`
    SELECT
      b.id_pembayaran,
      t.nomor_faktur,
      t.keterangan,
      p.nama_proyek,
      k.nama_klien,
      b.tanggal_bayar,
      b.nominal_bayar,
      b.status_verifikasi,
      b.catatan_verifikasi,
      b.dibuat_pada
    FROM pembayaran b
    JOIN tagihan t ON t.id_tagihan = b.id_tagihan
    JOIN proyek p ON p.id_proyek = t.id_proyek
    JOIN klien k ON k.id_klien = p.id_klien
    ORDER BY b.dibuat_pada DESC
  `);

  return result.rows;
}

async function getInvoiceStatusSummary() {
  const result = await db.query(`
    SELECT
      status,
      COUNT(*)::int AS jumlah,
      COALESCE(SUM(nominal), 0)::numeric AS total_nominal
    FROM tagihan
    GROUP BY status
    ORDER BY status
  `);

  return result.rows;
}

module.exports = {
  getSummary,
  getPaymentHistory,
  getInvoiceStatusSummary,
};
