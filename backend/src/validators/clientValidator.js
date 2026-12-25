const { z } = require('zod');

const clientCategoryEnum = z.enum(['individu', 'umkm', 'korporat', 'organisasi'], {
  errorMap: () => ({
    message: 'Kategori klien harus berupa individu, umkm, korporat, atau organisasi.',
  }),
});

const createClientSchema = z.object({
  nama_klien: z
    .string({ required_error: 'Nama klien wajib diisi.' })
    .trim()
    .min(2, 'Nama klien minimal 2 karakter.')
    .max(150, 'Nama klien maksimal 150 karakter.'),
  nama_instansi: z.string().trim().max(150).optional().nullable(),
  kategori_klien: clientCategoryEnum,
  email_kontak: z
    .string()
    .trim()
    .email('Format email kontak tidak valid.')
    .max(150)
    .transform((val) => val.toLowerCase())
    .optional()
    .nullable(),
  no_hp: z
    .string({ required_error: 'Nomor kontak/HP klien wajib diisi.' })
    .trim()
    .min(6, 'Nomor kontak minimal 6 karakter.')
    .max(30, 'Nomor kontak maksimal 30 karakter.'),
  alamat: z.string().trim().max(500).optional().nullable(),
  catatan: z.string().trim().max(1000).optional().nullable(),
  id_pengguna: z.coerce.number().int().positive().optional().nullable(),
  status_aktif: z.boolean().optional().default(true),
});

const updateClientSchema = z
  .object({
    nama_klien: z.string().trim().min(2, 'Nama klien minimal 2 karakter.').max(150).optional(),
    nama_instansi: z.string().trim().max(150).optional().nullable(),
    kategori_klien: clientCategoryEnum.optional(),
    email_kontak: z
      .string()
      .trim()
      .email('Format email kontak tidak valid.')
      .max(150)
      .transform((val) => val.toLowerCase())
      .optional()
      .nullable(),
    no_hp: z.string().trim().min(6, 'Nomor kontak minimal 6 karakter.').max(30).optional(),
    alamat: z.string().trim().max(500).optional().nullable(),
    catatan: z.string().trim().max(1000).optional().nullable(),
    id_pengguna: z.coerce.number().int().positive().optional().nullable(),
    status_aktif: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Minimal satu field harus dikirim untuk pembaruan.',
  });

const clientIdParamSchema = z.object({
  id: z.coerce.number().int().positive('ID klien tidak valid.'),
});

module.exports = {
  createClientSchema,
  updateClientSchema,
  clientIdParamSchema,
};
