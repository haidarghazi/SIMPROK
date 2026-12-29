const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');
const env = require('../config/env');
const { AppError } = require('../utils/errors');
const { extensionOf, ALLOWED_EXTENSIONS } = require('../utils/fileValidation');

const storage = multer.diskStorage({
  destination(_req, _file, cb) {
    fs.mkdir(env.uploadDir, { recursive: true }, (err) => cb(err, env.uploadDir));
  },
  filename(_req, file, cb) {
    cb(null, `${crypto.randomUUID()}.${extensionOf(file.originalname)}`);
  },
});

const parser = multer({
  storage,
  defParamCharset: 'utf8',
  limits: { fileSize: env.maxUploadMb * 1024 * 1024, files: 1, fields: 5, fieldSize: 10 * 1024 },
  fileFilter(_req, file, cb) {
    if (ALLOWED_EXTENSIONS.includes(extensionOf(file.originalname))) return cb(null, true);
    return cb(
      new AppError(400, `Format tidak didukung. Gunakan: ${ALLOWED_EXTENSIONS.join(', ')}.`, 'INVALID_FILE')
    );
  },
}).single('berkas');

function uploadSingle(req, res, next) {
  parser(req, res, (err) => {
    if (!err) {
      if (req.file) return next();
      return next(new AppError(400, 'Berkas wajib diunggah pada field "berkas".', 'FILE_REQUIRED'));
    }
    if (err instanceof AppError) return next(err);
    if (err.code === 'LIMIT_FILE_SIZE') {
      return next(new AppError(413, `Ukuran berkas maksimal ${env.maxUploadMb} MB.`, 'FILE_TOO_LARGE'));
    }
    if (err instanceof multer.MulterError || /multipart|form/i.test(err.message)) {
      return next(new AppError(400, 'Format unggahan tidak valid.', 'INVALID_UPLOAD'));
    }
    return next(err);
  });
}

module.exports = { uploadSingle };
