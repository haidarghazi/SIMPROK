const { AppError } = require('../utils/errors');
const { verifyAccessToken } = require('../utils/jwt');

/**
 * Middleware autentikasi utama (UC-01).
 * Membaca JWT dari header `Authorization: Bearer <token>`, memvalidasi tanda tangan,
 * dan menyematkan payload user ke `req.user`.
 */
function requireAuth(req, _res, next) {
  const authHeader = req.headers.authorization || '';
  const [scheme, token] = authHeader.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return next(
      new AppError(401, 'Token autentikasi tidak ditemukan. Silakan login terlebih dahulu.', 'UNAUTHORIZED')
    );
  }

  try {
    const decoded = verifyAccessToken(token);
    req.user = {
      id_pengguna: decoded.sub,
      nama: decoded.nama,
      email: decoded.email,
      role: decoded.role,
      id_klien: decoded.id_klien ?? null,
    };
    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(
        new AppError(401, 'Sesi login Anda telah berakhir. Silakan login kembali.', 'TOKEN_EXPIRED')
      );
    }
    return next(
      new AppError(401, 'Token autentikasi tidak valid.', 'INVALID_TOKEN')
    );
  }
}

/**
 * Middleware otorisasi berbasis peran (RBAC).
 * Contoh: requireRole('admin') atau requireRole('admin', 'tim')
 */
function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(
        new AppError(401, 'Token autentikasi tidak ditemukan. Silakan login terlebih dahulu.', 'UNAUTHORIZED')
      );
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(403, 'Akses ditolak. Peran Anda tidak memiliki izin untuk aksi ini.', 'FORBIDDEN')
      );
    }

    return next();
  };
}

/**
 * Middleware kepemilikan data klien (NF-02 & UT-03).
 * Digunakan oleh modul Proyek, Aset, Revisi, Tagihan agar klien
 * hanya dapat mengakses proyek / resource miliknya sendiri.
 *
 * @param {Function} resolveClientId - async/sync (req) => id_klien pemilik resource
 * @param {Object} options
 * @param {boolean} options.allowTim - izinkan role 'tim' mengakses resource (default: true)
 */
function requireClientOwnership(resolveClientId, { allowTim = true } = {}) {
  return async (req, _res, next) => {
    try {
      if (!req.user) {
        return next(
          new AppError(401, 'Token autentikasi tidak ditemukan. Silakan login terlebih dahulu.', 'UNAUTHORIZED')
        );
      }

      if (req.user.role === 'admin') {
        return next();
      }

      if (allowTim && req.user.role === 'tim') {
        return next();
      }

      if (req.user.role !== 'klien') {
        return next(
          new AppError(403, 'Akses ditolak. Anda tidak memiliki izin untuk mengakses resource ini.', 'FORBIDDEN')
        );
      }

      const ownerClientId = await resolveClientId(req);
      if (ownerClientId === null || ownerClientId === undefined) {
        return next(new AppError(404, 'Data yang diminta tidak ditemukan.', 'NOT_FOUND'));
      }

      if (Number(req.user.id_klien) !== Number(ownerClientId)) {
        return next(
          new AppError(
            403,
            'Akses ditolak. Anda hanya dapat mengakses data atau proyek milik Anda sendiri.',
            'FORBIDDEN_CLIENT_RESOURCE'
          )
        );
      }

      return next();
    } catch (err) {
      return next(err);
    }
  };
}

module.exports = {
  requireAuth,
  requireRole,
  requireClientOwnership,
};
