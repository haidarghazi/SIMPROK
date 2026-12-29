const { AppError } = require('../utils/errors');

function createProjectService({ projectRepository, briefRepository, fileStorage, notificationRepository }) {
  async function get(id) {
    const project = await projectRepository.findById(id);
    if (!project) throw new AppError(404, 'Proyek tidak ditemukan.', 'NOT_FOUND');
    return project;
  }

  async function assertRelations({ id_klien: idKlien, id_brief: idBrief }) {
    if (!(await projectRepository.clientExists(idKlien))) {
      throw new AppError(400, 'Klien yang dipilih tidak ditemukan.', 'CLIENT_NOT_FOUND');
    }
    if (!idBrief) return;
    const brief = await briefRepository.findById(idBrief);
    if (!brief || brief.id_klien !== idKlien) {
      throw new AppError(400, 'Brief tidak ditemukan atau milik klien lain.', 'INVALID_BRIEF');
    }
  }

  return {
    get,
    // Klien selalu dibatasi ke proyeknya sendiri, apa pun query yang dikirim (NF-02).
    list(filters, user) {
      if (user.role !== 'klien') return projectRepository.findAll(filters);
      if (!user.id_klien) return [];
      return projectRepository.findAll({ ...filters, id_klien: user.id_klien });
    },
    async detail(project) {
      return { ...project, tim_proyek: await projectRepository.findTeam(project.id_proyek) };
    },
    async create(data) {
      await assertRelations(data);
      const created = await projectRepository.create(data);
      return get(created.id_proyek);
    },
    async update(id, data) {
      const project = await get(id);
      // Proyek yang sudah punya data tidak boleh pindah ke klien lain (akan membocorkan diskusi/aset).
      if (data.id_klien !== undefined && data.id_klien !== project.id_klien) {
        throw new AppError(409, 'Klien pada proyek tidak bisa diganti.', 'CLIENT_LOCKED');
      }
      if (data.id_brief) await assertRelations({ id_klien: project.id_klien, id_brief: data.id_brief });
      await projectRepository.update(id, data);
      const updated = await get(id);
      if (
        data.status === 'menunggu_persetujuan' &&
        project.status !== 'menunggu_persetujuan' &&
        notificationRepository?.findClientUserId &&
        notificationRepository?.create
      ) {
        const clientUserId = await notificationRepository.findClientUserId(updated.id_klien);
        if (clientUserId) {
          await notificationRepository.create({
            id_pengguna: clientUserId,
            id_proyek: updated.id_proyek,
            tipe: 'persetujuan_proyek',
            pesan: `Proyek "${updated.nama_proyek}" siap ditinjau dan menunggu persetujuan hasil akhir Anda.`,
          });
        }
      }
      return updated;
    },
    async approve(project, data = {}, user = {}) {
      if (project.status !== 'menunggu_persetujuan') {
        throw new AppError(
          409,
          'Persetujuan hanya dapat dilakukan pada proyek berstatus "menunggu_persetujuan".',
          'INVALID_PROJECT_STATUS'
        );
      }
      const approved = await projectRepository.approve(project.id_proyek, {
        catatan: data?.catatan || null,
        nama_pengguna: user.nama,
      });
      if (!approved) {
        throw new AppError(409, 'Status proyek sudah berubah. Muat ulang data.', 'STATUS_CHANGED');
      }
      return approved;
    },
    async remove(id) {
      await get(id);
      const files = await projectRepository.findStoredFiles(id);
      await projectRepository.remove(id);
      await Promise.all(files.map((file) => fileStorage.remove(file)));
    },
    listClientOptions: () => projectRepository.listClientOptions(),
  };
}

module.exports = { createProjectService };
