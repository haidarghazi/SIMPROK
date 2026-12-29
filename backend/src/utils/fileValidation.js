const fs = require('fs/promises');
const path = require('path');
const { AppError } = require('./errors');

const startsWith = (buf, hex) => buf.subarray(0, hex.length / 2).toString('hex') === hex;
const isZip = (buf) => startsWith(buf, '504b0304');
const isPdf = (buf) => buf.subarray(0, 5).toString() === '%PDF-';

// Ekstensi yang diizinkan dan pemeriksaan isi (magic bytes), agar berkas tidak bisa sekadar di-rename.
const CHECKS = {
  png: (b) => startsWith(b, '89504e470d0a1a0a'),
  jpg: (b) => startsWith(b, 'ffd8ff'),
  jpeg: (b) => startsWith(b, 'ffd8ff'),
  pdf: isPdf,
  ai: (b) => isPdf(b) || b.subarray(0, 4).toString() === '%!PS',
  zip: isZip,
  docx: isZip,
  txt: (b) => !b.includes(0),
  svg: (b) => /<svg[\s>]/i.test(b.toString('utf8')),
};
const ALLOWED_EXTENSIONS = Object.keys(CHECKS);
const MAX_SVG_BYTES = 10 * 1024 * 1024;

const extensionOf = (name) => path.extname(name).slice(1).toLowerCase();
const invalid = (message) => new AppError(400, message, 'INVALID_FILE');

async function validateFileContent(file) {
  const ext = extensionOf(file.originalname);
  if (!CHECKS[ext]) throw invalid('Format berkas tidak didukung.');
  if (file.size === 0) throw invalid('Berkas kosong.');
  if (ext === 'svg' && file.size > MAX_SVG_BYTES) throw invalid('Berkas SVG maksimal 10 MB.');

  const handle = await fs.open(file.path, 'r');
  let head;
  try {
    head = Buffer.alloc(ext === 'svg' ? file.size : Math.min(file.size, 4096));
    await handle.read(head, 0, head.length, 0);
  } finally {
    await handle.close();
  }

  if (!CHECKS[ext](head)) throw invalid(`Isi berkas tidak sesuai dengan format .${ext}.`);
  // Penyaring dasar; unduhan tetap dipaksa sebagai attachment.
  if (ext === 'svg' && /<script|\son\w+\s*=|javascript:|<foreignObject/i.test(head.toString('utf8'))) {
    throw invalid('SVG mengandung skrip dan ditolak.');
  }
  return ext;
}

module.exports = { validateFileContent, extensionOf, ALLOWED_EXTENSIONS };
