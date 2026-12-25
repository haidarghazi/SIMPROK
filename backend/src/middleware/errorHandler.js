const { AppError } = require('../utils/errors');
const env = require('../config/env');

function notFoundHandler(req, _res, next) {
  next(new AppError(404, `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan.`, 'NOT_FOUND'));
}

function errorHandler(err, _req, res, _next) {
  // Handle PostgreSQL unique violation gracefully
  if (err && err.code === '23505') {
    return res.status(409).json({
      success: false,
      code: 'CONFLICT',
      message: 'Data dengan nilai unik tersebut sudah terdaftar.',
    });
  }

  // Handle PostgreSQL invalid input syntax (e.g., invalid enum / integer)
  if (err && err.code === '22P02') {
    return res.status(400).json({
      success: false,
      code: 'BAD_REQUEST',
      message: 'Format parameter atau data tidak valid.',
    });
  }

  const statusCode = err instanceof AppError ? err.statusCode : 500;
  const code = err instanceof AppError ? err.code : 'INTERNAL_SERVER_ERROR';
  const message =
    err instanceof AppError
      ? err.message
      : 'Terjadi kesalahan pada server. Silakan coba beberapa saat lagi.';

  const payload = {
    success: false,
    code,
    message,
  };

  if (err instanceof AppError && err.details) {
    payload.details = err.details;
  }

  if (statusCode >= 500 && env.nodeEnv !== 'test') {
    console.error('[ServerError]', err);
  }

  return res.status(statusCode).json(payload);
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
