
const { z } = require('zod');

const id = z.coerce
  .number()
  .int()
  .positive('ID tidak valid.')
  .max(2147483647, 'ID tidak valid.');

const text = (label, max, min = 2) =>
  z
    .string({ required_error: `${label} wajib diisi.` })
    .trim()
    .min(min, `${label} minimal ${min} karakter.`)
    .max(max, `${label} maksimal ${max} karakter.`);

const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Tanggal harus berformat YYYY-MM-DD.')
  .refine((value) => {
    const parsed = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value);
  }, 'Tanggal tidak valid.');

const money = z.coerce
  .number()
  .positive('Nominal harus lebih dari nol.')
  .max(99999999999999, 'Nominal terlalu besar.');

const nonEmpty = (schema) =>
  schema.refine(
    (data) => Object.keys(data).length > 0,
    { message: 'Minimal satu field harus dikirim.' }
  );

const createInvoice = z.object({
  id_proyek: id,
  nomor_faktur: text('Nomor faktur', 50),
  keterangan: text('Keterangan', 255),
  nominal: money,
  tanggal_terbit: date.optional(),
  tanggal_jatuh_tempo: date,
});

const updateInvoice = nonEmpty(
  z.object({
    keterangan: text('Keterangan', 255).optional(),
    nominal: money.optional(),
    tanggal_terbit: date.optional(),
    tanggal_jatuh_tempo: date.optional(),
  }).partial()
);

const uploadProofFields = z.object({
  tanggal_bayar: date,
  nominal_bayar: money,
});

const verifyPayment = z.object({
  status_verifikasi: z.enum(['disetujui', 'ditolak']),
  catatan_verifikasi: z.string().trim().max(2000).nullish(),
});

const invoiceQuery = z.object({
  status: z.enum([
    'belum_lunas',
    'verifikasi_bukti',
    'jatuh_tempo',
    'lunas',
  ]).optional(),
  search: z.string().trim().max(150).optional(),
});

module.exports = {
  id,
  createInvoice,
  updateInvoice,
  uploadProofFields,
  verifyPayment,
  invoiceQuery,
};
