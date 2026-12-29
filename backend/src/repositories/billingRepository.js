
const db = require('../config/db');
const { insertRow, updateRow, transaction } = require('./helpers');

const INVOICE_FIELDS = [
  'id_proyek',
  'nomor_faktur',
  'keterangan',
  'nominal',
  'tanggal_terbit',
  'tanggal_jatuh_tempo',
  'status',
  'dibuat_oleh',
];

async function findAll({ id_klien, status, search } = {}) {
  const result = await db.query(
    `SELECT
       t.*,
       p.nama_proyek,
       p.id_klien,
       k.nama_klien,
       k.nama_instansi
     FROM tagihan t
     JOIN proyek p ON p.id_proyek = t.id_proyek
     JOIN klien k ON k.id_klien = p.id_klien
     WHERE ($1::int IS NULL OR p.id_klien = $1)
       AND ($2::text IS NULL OR t.status = $2)
       AND (
         $3::text IS NULL
         OR t.nomor_faktur ILIKE '%' || $3 || '%'
         OR t.keterangan ILIKE '%' || $3 || '%'
         OR p.nama_proyek ILIKE '%' || $3 || '%'
         OR k.nama_klien ILIKE '%' || $3 || '%'
       )
     ORDER BY t.dibuat_pada DESC`,
    [id_klien ?? null, status ?? null, search ?? null]
  );

  return result.rows;
}

async function findById(id) {
  const result = await db.query(
    `SELECT
       t.*,
       p.nama_proyek,
       p.id_klien,
       k.nama_klien,
       k.nama_instansi
     FROM tagihan t
     JOIN proyek p ON p.id_proyek = t.id_proyek
     JOIN klien k ON k.id_klien = p.id_klien
     WHERE t.id_tagihan = $1`,
    [id]
  );

  return result.rows[0] || null;
}

async function findPayments(idTagihan) {
  const result = await db.query(
    `SELECT
       b.*,
       pengunggah.nama AS nama_pengunggah,
       verifikator.nama AS nama_verifikator
     FROM pembayaran b
     LEFT JOIN pengguna pengunggah
       ON pengunggah.id_pengguna = b.id_pengunggah
     LEFT JOIN pengguna verifikator
       ON verifikator.id_pengguna = b.id_verifikator
     WHERE b.id_tagihan = $1
     ORDER BY b.dibuat_pada DESC`,
    [idTagihan]
  );

  return result.rows;
}

async function findPaymentById(idPembayaran) {
  const result = await db.query(
    `SELECT
       b.*,
       t.id_tagihan,
       t.id_proyek,
       t.nomor_faktur,
       t.nominal,
       t.status AS status_tagihan,
       p.id_klien,
       p.nama_proyek
     FROM pembayaran b
     JOIN tagihan t ON t.id_tagihan = b.id_tagihan
     JOIN proyek p ON p.id_proyek = t.id_proyek
     WHERE b.id_pembayaran = $1`,
    [idPembayaran]
  );

  return result.rows[0] || null;
}

async function createInvoice(data) {
  return insertRow(db, 'tagihan', data, INVOICE_FIELDS);
}

async function updateInvoice(id, data) {
  return updateRow(
    db,
    'tagihan',
    'id_tagihan',
    id,
    data,
    INVOICE_FIELDS
  );
}

async function createPayment(data) {
  const fields = [
    'id_tagihan',
    'nama_berkas',
    'nama_simpan',
    'tipe_berkas',
    'ukuran_berkas',
    'tanggal_bayar',
    'nominal_bayar',
    'status_verifikasi',
    'id_pengunggah',
  ];

  return insertRow(db, 'pembayaran', data, fields);
}

async function updatePayment(id, data) {
  const fields = [
    'status_verifikasi',
    'catatan_verifikasi',
    'id_verifikator',
    'diverifikasi_pada',
  ];

  return updateRow(
    db,
    'pembayaran',
    'id_pembayaran',
    id,
    data,
    fields
  );
}

async function updateInvoiceStatus(id, status) {
  return db.query(
    `UPDATE tagihan
     SET status = $2,
         diperbarui_pada = NOW()
     WHERE id_tagihan = $1`,
    [id, status]
  );
}

async function hasPendingPayment(idTagihan) {
  const result = await db.query(
    `SELECT 1
     FROM pembayaran
     WHERE id_tagihan = $1
       AND status_verifikasi = 'menunggu'
     LIMIT 1`,
    [idTagihan]
  );

  return result.rowCount > 0;
}

async function getDashboardSummary() {
  const result = await db.query(
    `SELECT
       COUNT(*)::int AS total_tagihan,
       COALESCE(SUM(nominal), 0)::numeric AS total_nominal,
       COALESCE(SUM(nominal) FILTER (
         WHERE status = 'verifikasi_bukti'
       ), 0)::numeric AS menunggu_verifikasi,
       COALESCE(SUM(nominal) FILTER (
         WHERE status = 'lunas'
       ), 0)::numeric AS sudah_terbayar,
       COUNT(*) FILTER (
         WHERE status = 'belum_lunas'
       )::int AS belum_lunas,
       COUNT(*) FILTER (
         WHERE status = 'jatuh_tempo'
       )::int AS jatuh_tempo
     FROM tagihan`
  );

  return result.rows[0];
}

async function verifyPayment(idPembayaran, data) {
  return transaction(async (client) => {
    const payment = await client.query(
      `SELECT
         b.id_pembayaran,
         b.id_tagihan,
         t.nominal
       FROM pembayaran b
       JOIN tagihan t ON t.id_tagihan = b.id_tagihan
       WHERE b.id_pembayaran = $1
       FOR UPDATE OF b, t`,
      [idPembayaran]
    );

    if (!payment.rowCount) return null;

    const current = payment.rows[0];

    await client.query(
      `UPDATE pembayaran
       SET status_verifikasi = $2,
           catatan_verifikasi = $3,
           id_verifikator = $4,
           diverifikasi_pada = NOW()
       WHERE id_pembayaran = $1`,
      [
        idPembayaran,
        data.status_verifikasi,
        data.catatan_verifikasi ?? null,
        data.id_verifikator,
      ]
    );

    const invoiceStatus =
      data.status_verifikasi === 'disetujui'
        ? 'lunas'
        : 'belum_lunas';

    await client.query(
      `UPDATE tagihan
       SET status = $2,
           diperbarui_pada = NOW()
       WHERE id_tagihan = $1`,
      [current.id_tagihan, invoiceStatus]
    );

    return {
      id_pembayaran: Number(idPembayaran),
      id_tagihan: current.id_tagihan,
      status_verifikasi: data.status_verifikasi,
      status_tagihan: invoiceStatus,
    };
  });
}

module.exports = {
  findAll,
  findById,
  findPayments,
  findPaymentById,
  createInvoice,
  updateInvoice,
  createPayment,
  updatePayment,
  updateInvoiceStatus,
  hasPendingPayment,
  getDashboardSummary,
  verifyPayment,
};
