const { AppError } = require('../utils/errors');

function createDiscussionService({ discussionRepository }) {
  return {
    list: (idProyek, filters) => discussionRepository.findByProject(idProyek, filters),
    create: (idProyek, data, user) =>
      discussionRepository.create({ ...data, id_proyek: idProyek, id_pengirim: user.id_pengguna }),
    async get(id) {
      const message = await discussionRepository.findById(id);
      if (!message) throw new AppError(404, 'Pesan tidak ditemukan.', 'NOT_FOUND');
      return message;
    },
    async remove(message, user) {
      if (user.role !== 'admin' && Number(message.id_pengirim) !== Number(user.id_pengguna)) {
        throw new AppError(403, 'Anda hanya dapat menghapus pesan sendiri.', 'FORBIDDEN');
      }
      await discussionRepository.remove(message.id_pesan);
    },
  };
}

module.exports = { createDiscussionService };
