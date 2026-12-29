const { AppError } = require('../utils/errors');

const NEXT_STATUS = { baru: 'dikerjakan', dikerjakan: 'selesai', selesai: null };
const OPEN_PROJECT = ['berjalan', 'menunggu_persetujuan'];

function createRevisionService({ revisionRepository }) {
  async function get(id) {
    const revision = await revisionRepository.findById(id);
    if (!revision) throw new AppError(404, 'Revisi tidak ditemukan.', 'NOT_FOUND');
    return revision;
  }

  return {
    get,
    list: (idProyek, filters) => revisionRepository.findByProject(idProyek, filters),
    projectHistory: (idProyek) => revisionRepository.findProjectHistory(idProyek),
    async detail(revision) {
      return { ...revision, riwayat: await revisionRepository.findHistory(revision.id_revisi) };
    },
    async submit(project, data, user) {
      if (!OPEN_PROJECT.includes(project.status)) {
        throw new AppError(409, 'Revisi hanya dapat diajukan pada proyek yang sedang berjalan.', 'PROJECT_NOT_OPEN');
      }
      return revisionRepository.create({ ...data, id_proyek: project.id_proyek, id_pemohon: user.id_pengguna });
    },
    async changeStatus(id, { status, tenggat, catatan }, user) {
      const revision = await get(id);
      if (NEXT_STATUS[revision.status] !== status) {
        throw new AppError(
          409,
          `Status tidak dapat diubah dari "${revision.status}" ke "${status}". Urutan: baru, dikerjakan, selesai.`,
          'INVALID_STATUS_TRANSITION'
        );
      }
      const updated = await revisionRepository.updateStatus(id, {
        from: revision.status, to: status, tenggat, catatan, id_pengubah: user.id_pengguna,
      });
      if (!updated) {
        throw new AppError(409, 'Status revisi sudah diubah pengguna lain. Muat ulang data.', 'STATUS_CHANGED');
      }
      return updated;
    },
  };
}

module.exports = { createRevisionService, NEXT_STATUS };
