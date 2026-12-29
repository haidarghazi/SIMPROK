const { AppError } = require('../utils/errors');

function createTaskService({ taskRepository }) {
  async function get(id) {
    const task = await taskRepository.findById(id);
    if (!task) throw new AppError(404, 'Tugas tidak ditemukan.', 'NOT_FOUND');
    return task;
  }

  async function assertMember(idAnggota) {
    if (idAnggota && !(await taskRepository.memberIsActive(idAnggota))) {
      throw new AppError(400, 'Anggota tim tidak ditemukan atau nonaktif.', 'INVALID_MEMBER');
    }
  }

  const completion = (status, previous) => {
    if (status === undefined || status === previous) return {};
    return { selesai_pada: status === 'selesai' ? new Date().toISOString() : null };
  };

  return {
    get,
    list: (idProyek) => taskRepository.findByProject(idProyek),
    listMembers: () => taskRepository.listMembers(),
    async create(idProyek, data) {
      await assertMember(data.id_anggota);
      const row = await taskRepository.create({ ...data, ...completion(data.status), id_proyek: idProyek });
      return get(row.id_tugas);
    },
    async update(id, data) {
      const task = await get(id);
      if (data.id_anggota !== task.id_anggota) await assertMember(data.id_anggota);
      await taskRepository.update(id, { ...data, ...completion(data.status, task.status) });
      return get(id);
    },
    async remove(id) {
      await get(id);
      await taskRepository.remove(id);
    },
  };
}

module.exports = { createTaskService };
