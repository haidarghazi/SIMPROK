const fs = require('fs');
const os = require('os');
const path = require('path');
const { validateFileContent } = require('../src/utils/fileValidation');
const { createRevisionService } = require('../src/services/revisionService');
const v = require('../src/validators/projectModuleValidator');

function tempFile(originalname, content) {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'simprok-')), 'f');
  fs.writeFileSync(file, content);
  return { originalname, path: file, size: Buffer.byteLength(content) };
}

describe('Unit modul proyek (tanpa database)', () => {
  test('UT-05 proyek tanpa klien ditolak validasi', () => {
    expect(v.createProject.safeParse({ nama_proyek: 'Logo' }).success).toBe(false);
  });

  test('UT-06/07 isi berkas harus cocok dengan ekstensinya', async () => {
    await expect(validateFileContent(tempFile('a.pdf', '%PDF-1.7 isi'))).resolves.toBe('pdf');
    await expect(validateFileContent(tempFile('a.png', 'bukan png'))).rejects.toMatchObject({ code: 'INVALID_FILE' });
    await expect(validateFileContent(tempFile('a.svg', '<svg onload="x()"></svg>'))).rejects.toMatchObject({
      code: 'INVALID_FILE',
    });
  });

  test('UT-09 lompatan status revisi ditolak', async () => {
    const service = createRevisionService({
      revisionRepository: { findById: async () => ({ id_revisi: 1, status: 'baru' }) },
    });
    await expect(service.changeStatus(1, { status: 'selesai' }, {})).rejects.toMatchObject({
      code: 'INVALID_STATUS_TRANSITION',
    });
  });
});
