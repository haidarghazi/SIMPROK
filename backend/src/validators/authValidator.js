const { z } = require('zod');

const loginSchema = z.object({
  email: z
    .string({ required_error: 'Email wajib diisi.' })
    .trim()
    .min(1, 'Email wajib diisi.')
    .email('Format email tidak valid.')
    .transform((val) => val.toLowerCase()),
  password: z
    .string({ required_error: 'Kata sandi wajib diisi.' })
    .min(1, 'Kata sandi wajib diisi.'),
  portal: z.enum(['studio', 'klien']).optional(),
  rememberMe: z.boolean().optional().default(false),
});

module.exports = { loginSchema };
