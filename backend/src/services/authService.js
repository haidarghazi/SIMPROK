const bcrypt = require('bcrypt');
const { AppError } = require('../utils/errors');
const { signAccessToken } = require('../utils/jwt');
const env = require('../config/env');

const REDIRECT_BY_ROLE = {
  admin: '/dasbor-admin',
  tim: '/ruang-kerja-tim',
  klien: '/portal-klien',
};

function sanitizeUser(user) {
  return {
    id_pengguna: user.id_pengguna,
    nama: user.nama,
    email: user.email,
    role: user.role,
    status_aktif: user.status_aktif,
    id_klien: user.id_klien ?? null,
    nama_instansi: user.nama_instansi ?? null,
    kategori_klien: user.kategori_klien ?? null,
    jabatan: user.jabatan ?? null,
    posisi: user.posisi ?? null,
    spesialisasi: user.spesialisasi ?? null,
    dibuat_pada: user.dibuat_pada ?? null,
    diperbarui_pada: user.diperbarui_pada ?? null,
  };
}

function createAuthService({ userRepository }) {
  async function login({ email, password, portal, rememberMe = false }) {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await userRepository.findByEmailWithPassword(normalizedEmail);

    if (!user) {
      throw new AppError(401, 'Email atau kata sandi salah.', 'INVALID_CREDENTIALS');
    }

    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      throw new AppError(401, 'Email atau kata sandi salah.', 'INVALID_CREDENTIALS');
    }

    if (!user.status_aktif) {
      throw new AppError(
        403,
        'Akun Anda sedang dinonaktifkan. Silakan hubungi Admin Studio.',
        'ACCOUNT_INACTIVE'
      );
    }

    // Validasi kesesuaian tab portal pada halaman login (Tim Studio / Admin vs Portal Klien)
    if (portal === 'studio' && user.role === 'klien') {
      throw new AppError(
        403,
        'Akun ini terdaftar sebagai Klien. Silakan masuk melalui tab Portal Klien.',
        'PORTAL_MISMATCH'
      );
    }

    if (portal === 'klien' && user.role !== 'klien') {
      throw new AppError(
        403,
        'Akun ini terdaftar sebagai Tim Studio / Admin. Silakan masuk melalui tab Tim Studio / Admin.',
        'PORTAL_MISMATCH'
      );
    }

    const tokenPayload = {
      sub: user.id_pengguna,
      nama: user.nama,
      email: user.email,
      role: user.role,
      id_klien: user.id_klien ?? null,
    };

    const accessToken = signAccessToken(tokenPayload, { rememberMe });
    const expiresIn = rememberMe ? env.jwtExpiresRemember : env.jwtExpiresIn;

    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn,
      redirectTo: REDIRECT_BY_ROLE[user.role] || '/',
      user: sanitizeUser(user),
    };
  }

  async function getCurrentUser(idPengguna) {
    const user = await userRepository.findById(idPengguna);
    if (!user) {
      throw new AppError(404, 'Akun pengguna tidak ditemukan.', 'NOT_FOUND');
    }
    if (!user.status_aktif) {
      throw new AppError(
        403,
        'Akun Anda sedang dinonaktifkan. Silakan hubungi Admin Studio.',
        'ACCOUNT_INACTIVE'
      );
    }
    return {
      redirectTo: REDIRECT_BY_ROLE[user.role] || '/',
      user: sanitizeUser(user),
    };
  }

  return {
    login,
    getCurrentUser,
    sanitizeUser,
  };
}

module.exports = {
  createAuthService,
  REDIRECT_BY_ROLE,
};
