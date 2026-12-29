const { AppError } = require('../utils/errors');

function createBriefService({ briefRepository, projectRepository }) {
  async function get(id) {
    const brief = await briefRepository.findById(id);
    if (!brief) throw new AppError(404, 'Brief tidak ditemukan.', 'NOT_FOUND');
    return brief;
  }

  async function assertClient(idKlien) {
    if (!(await projectRepository.clientExists(idKlien))) {
      throw new AppError(400, 'Klien yang dipilih tidak ditemukan.', 'CLIENT_NOT_FOUND');
    }
  }

  return {
    list: (filters) => briefRepository.findAll(filters),
    get,
    async create(data, user) {
      await assertClient(data.id_klien);
      return briefRepository.create({ ...data, dibuat_oleh: user.id_pengguna });
    },
    async update(id, data) {
      const brief = await get(id);
      if (data.id_klien !== undefined && data.id_klien !== brief.id_klien) {
        if (brief.id_proyek) {
          throw new AppError(409, 'Klien tidak bisa diganti karena brief sudah dipakai proyek.', 'BRIEF_IN_USE');
        }
        await assertClient(data.id_klien);
      }
      return briefRepository.update(id, data);
    },
    async remove(id) {
      const brief = await get(id);
      if (brief.id_proyek) {
        throw new AppError(409, 'Brief tidak bisa dihapus karena sudah dipakai proyek.', 'BRIEF_IN_USE');
      }
      await briefRepository.remove(id);
    },
  };
}

module.exports = { createBriefService };
