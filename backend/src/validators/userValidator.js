const { z } = require('zod');

const roleEnum = z.enum(['admin', 'tim', 'klien'], {
  errorMap: () => ({ message: 'Peran harus berupa admin, tim, atau klien.' }),
});

const clientCategoryEnum = z.enum(['individu', 'umkm', 'korporat', 'organisasi'], {
  errorMap: () => ({
    message: 'Kategori klien harus berupa individu, umkm, korporat, atau organisasi.',
  }),
});

const createUserSchema = z.object({
  nama: z
    .string({ required_error: 'Nama wajib diisi.' })
    .trim()
    .min(2, 'Nama minimal 2 karakter.')
    .max(120, 'Nama maksimal 120 karakter.'),
  email: z
    .string({ required_error: 'Email wajib diisi.' })
    .trim()
    .email('Format email tidak valid.')
    .max(150, 'Email maksimal 150 karakter.')
    .transform((val) => val.toLowerCase()),
  password: z
    .string({ required_error: 'Kata sandi wajib diisi.' })
    .min(8, 'Kata sandi minimal 8 karakter.')
    .max(100, 'Kata sandi maksimal 100 karakter.'),
  role: roleEnum,
  status_aktif: z.boolean().optional().default(true),
  jabatan: z.string().trim().max(100).optional(),
  posisi: z.string().trim().max(100).optional(),
  spesialisasi: z.string().trim().max(120).optional(),
  no_hp: z.string().trim().max(30).optional(),
  nama_instansi: z.string().trim().max(150).optional(),
  kategori_klien: clientCategoryEnum.optional(),
  alamat: z.string().trim().max(500).optional(),
});

const updateUserSchema = z
  .object({
    nama: z.string().trim().min(2, 'Nama minimal 2 karakter.').max(120).optional(),
    email: z
      .string()
      .trim()
      .email('Format email tidak valid.')
      .max(150)
      .transform((val) => val.toLowerCase())
      .optional(),
    password: z.string().min(8, 'Kata sandi minimal 8 karakter.').max(100).optional(),
    role: roleEnum.optional(),
    status_aktif: z.boolean().optional(),
    jabatan: z.string().trim().max(100).optional(),
    posisi: z.string().trim().max(100).optional(),
    spesialisasi: z.string().trim().max(120).optional(),
    no_hp: z.string().trim().max(30).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Minimal satu field harus dikirim untuk pembaruan.',
  });

const updateUserStatusSchema = z.object({
  status_aktif: z.boolean({ required_error: 'Status aktif wajib berupa boolean.' }),
});

const idParamSchema = z.object({
  id: z.coerce.number().int().positive('ID tidak valid.'),
});

module.exports = {
  createUserSchema,
  updateUserSchema,
  updateUserStatusSchema,
  idParamSchema,
};
