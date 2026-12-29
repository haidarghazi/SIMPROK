const { z } = require('zod');

const id = z.coerce.number().int().positive('ID tidak valid.').max(2147483647, 'ID tidak valid.');
const text = (label, max, min = 2) =>
  z
    .string({ required_error: `${label} wajib diisi.` })
    .trim()
    .min(min, `${label} minimal ${min} karakter.`)
    .max(max, `${label} maksimal ${max} karakter.`);
const optionalText = (label, max) => z.string().trim().max(max, `${label} maksimal ${max} karakter.`).nullish();
const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Tanggal harus berformat YYYY-MM-DD.')
  .refine((v) => {
    const d = new Date(`${v}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v);
  }, 'Tanggal tidak valid.');
const money = z.number().nonnegative('Nominal tidak boleh negatif.').max(999999999999);
const nonEmpty = (schema) =>
  schema.refine((data) => Object.keys(data).length > 0, { message: 'Minimal satu field harus dikirim.' });

const idParam = z.object({ id });

// UC-04 Brief
const briefShape = z.object({
  id_klien: z.number({ required_error: 'Klien wajib dipilih.' }).int().positive(),
  judul: text('Judul brief', 150),
  jenis_layanan: text('Jenis layanan', 100),
  kebutuhan: text('Kebutuhan', 5000),
  lingkup: text('Lingkup pekerjaan', 5000),
  target: optionalText('Target', 2000),
  anggaran: money.nullish(),
  deadline: date.nullish(),
});
const createBrief = briefShape;
const updateBrief = nonEmpty(briefShape.partial());

// UC-05 Proyek. Status 'disetujui' hanya lewat persetujuan klien (UC-12).
const projectStatus = z.enum(['terjadwal', 'berjalan', 'menunggu_persetujuan', 'selesai', 'dibatalkan']);
const projectShape = z.object({
  id_klien: z.number({ required_error: 'Klien wajib dipilih.' }).int().positive(),
  id_brief: z.number().int().positive().nullish(),
  nama_proyek: text('Nama proyek', 150),
  deskripsi: optionalText('Deskripsi', 5000),
  jenis_layanan: optionalText('Jenis layanan', 100),
  status: projectStatus.optional(),
  tanggal_mulai: date.nullish(),
  tenggat: date.nullish(),
  nilai_kontrak: money.nullish(),
});
const createProject = projectShape;
const updateProject = nonEmpty(projectShape.partial());
const approveProject = z
  .object({
    catatan: optionalText('Catatan persetujuan', 1000),
  })
  .optional()
  .default({});

// UC-06 Tugas
const taskShape = z.object({
  judul: text('Judul tugas', 150),
  deskripsi: optionalText('Deskripsi', 5000),
  id_anggota: z.number().int().positive().nullish(),
  status: z.enum(['terjadwal', 'berjalan', 'selesai']).optional(),
  tenggat: date.nullish(),
});
const createTask = taskShape;
const updateTask = nonEmpty(taskShape.partial());

// UC-13 Diskusi
const createMessage = z.object({
  isi: text('Pesan', 2000, 1),
  topik: text('Topik', 150, 1).optional(),
});
const messageQuery = z.object({
  topik: z.string().trim().max(150).optional(),
  after_id: id.optional(),
  limit: z.coerce.number().int().min(1).max(200).default(100),
});

// UC-07 Aset
const uploadFields = z.object({
  jenis_aset: z.enum(['logo', 'foto', 'teks', 'referensi', 'lainnya']).default('lainnya'),
  catatan: optionalText('Catatan', 1000),
});
const assetStatus = z.object({ status: z.enum(['ditinjau', 'diterima', 'ditolak']) });

// UC-08 / UC-09 Revisi
const createRevision = z.object({
  judul: text('Judul revisi', 150),
  deskripsi: text('Deskripsi revisi', 5000, 5),
  layar_terkait: optionalText('Layar terkait', 150),
});
const revisionStatus = z.object({
  status: z.enum(['baru', 'dikerjakan', 'selesai'], {
    errorMap: () => ({ message: 'Status harus baru, dikerjakan, atau selesai.' }),
  }),
  tenggat: date.nullish(),
  catatan: optionalText('Catatan', 1000),
});

const projectQuery = z.object({
  status: z.string().optional(),
  search: z.string().trim().max(150).optional(),
  id_klien: id.optional(),
});
const revisionQuery = z.object({ status: z.enum(['baru', 'dikerjakan', 'selesai']).optional() });

module.exports = {
  idParam, createBrief, updateBrief, createProject, updateProject, approveProject, createTask, updateTask,
  createMessage, messageQuery, uploadFields, assetStatus, createRevision, revisionStatus,
  projectQuery, revisionQuery,
};
