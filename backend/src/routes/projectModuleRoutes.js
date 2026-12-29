const express = require('express');
const { validate } = require('../middleware/validate');
const { requireAuth, requireRole, requireClientOwnership } = require('../middleware/auth');
const { uploadSingle } = require('../middleware/upload');
const fileStorage = require('../services/fileStorage');
const v = require('../validators/projectModuleValidator');

const handle = (fn) => async (req, res, next) => {
  try {
    await fn(req, res);
  } catch (err) {
    next(err);
  }
};
const send = (res, data, message, status = 200) =>
  res.status(status).json({ success: true, ...(message && { message }), data });

function createProjectModuleRoutes({ briefs, projects, tasks, discussions, assets, revisions, notifications }) {
  const router = express.Router();
  const studio = requireRole('admin', 'tim');
  const owner = requireClientOwnership((req) => req.project.id_klien);
  const id = validate(v.idParam, 'params');

  // Query disimpan di req.filters supaya tidak menimpa req.query.
  const query = (schema) => (req, res, next) => {
    const probe = { query: req.query };
    validate(schema, 'query')(probe, res, (err) => {
      req.filters = probe.query;
      next(err);
    });
  };

  const load = (resolve) => async (req, _res, next) => {
    try {
      req.project = await resolve(req);
      next();
    } catch (err) {
      next(err);
    }
  };
  const loadProject = load((req) => projects.get(req.params.id));
  // Resource anak (pesan, aset, revisi): muat dulu, lalu cek kepemilikan lewat proyeknya.
  const loadChild = (service) =>
    load(async (req) => {
      req.resource = await service.get(req.params.id);
      return projects.get(req.resource.id_proyek);
    });
  const inProject = [requireAuth, id, loadProject, owner];
  const onChild = (service) => [requireAuth, id, loadChild(service), owner];

  // Pilihan untuk form (tim tidak punya akses ke /api/users dan /api/clients)
  router.get('/client-options', requireAuth, studio, handle(async (_req, res) => send(res, await projects.listClientOptions())));
  router.get('/team-members', requireAuth, studio, handle(async (_req, res) => send(res, await tasks.listMembers())));

  // UC-04 Brief
  router.get('/briefs', requireAuth, studio, query(v.projectQuery), handle(async (req, res) => send(res, await briefs.list(req.filters))));
  router.get('/briefs/:id', requireAuth, studio, id, handle(async (req, res) => send(res, await briefs.get(req.params.id))));
  router.post('/briefs', requireAuth, studio, validate(v.createBrief), handle(async (req, res) =>
    send(res, await briefs.create(req.body, req.user), 'Brief berhasil disimpan.', 201)));
  router.put('/briefs/:id', requireAuth, studio, id, validate(v.updateBrief), handle(async (req, res) =>
    send(res, await briefs.update(req.params.id, req.body), 'Brief berhasil diperbarui.')));
  router.delete('/briefs/:id', requireAuth, studio, id, handle(async (req, res) => {
    await briefs.remove(req.params.id);
    send(res, null, 'Brief berhasil dihapus.');
  }));

  // UC-05 Proyek
  router.get('/projects', requireAuth, query(v.projectQuery), handle(async (req, res) =>
    send(res, await projects.list(req.filters, req.user))));
  router.get('/projects/:id', inProject, handle(async (req, res) => send(res, await projects.detail(req.project))));
  router.post('/projects', requireAuth, studio, validate(v.createProject), handle(async (req, res) =>
    send(res, await projects.create(req.body), 'Proyek berhasil dibuat.', 201)));
  router.put('/projects/:id', requireAuth, studio, id, validate(v.updateProject), handle(async (req, res) =>
    send(res, await projects.update(req.params.id, req.body), 'Proyek berhasil diperbarui.')));
  router.patch('/projects/:id/approve', requireAuth, requireRole('klien'), id, loadProject, owner, validate(v.approveProject), handle(async (req, res) =>
    send(res, await projects.approve(req.project, req.body, req.user), 'Hasil akhir proyek berhasil disetujui.')));
  router.delete('/projects/:id', requireAuth, requireRole('admin'), id, handle(async (req, res) => {
    await projects.remove(req.params.id);
    send(res, null, 'Proyek berhasil dihapus.');
  }));

  // UC-06 Tugas Tim
  router.get('/projects/:id/tasks', requireAuth, studio, id, loadProject, handle(async (req, res) =>
    send(res, await tasks.list(req.params.id))));
  router.post('/projects/:id/tasks', requireAuth, studio, id, loadProject, validate(v.createTask), handle(async (req, res) =>
    send(res, await tasks.create(req.params.id, req.body), 'Tugas berhasil ditambahkan.', 201)));
  router.get('/tasks/:id', requireAuth, studio, id, handle(async (req, res) => send(res, await tasks.get(req.params.id))));
  router.put('/tasks/:id', requireAuth, studio, id, validate(v.updateTask), handle(async (req, res) =>
    send(res, await tasks.update(req.params.id, req.body), 'Tugas berhasil diperbarui.')));
  router.delete('/tasks/:id', requireAuth, studio, id, handle(async (req, res) => {
    await tasks.remove(req.params.id);
    send(res, null, 'Tugas berhasil dihapus.');
  }));

  // UC-13 Diskusi
  router.get('/projects/:id/discussions', inProject, query(v.messageQuery), handle(async (req, res) =>
    send(res, await discussions.list(req.params.id, req.filters))));
  router.post('/projects/:id/discussions', inProject, validate(v.createMessage), handle(async (req, res) =>
    send(res, await discussions.create(req.params.id, req.body, req.user), 'Pesan terkirim.', 201)));
  router.delete('/discussions/:id', onChild(discussions), handle(async (req, res) => {
    await discussions.remove(req.resource, req.user);
    send(res, null, 'Pesan dihapus.');
  }));

  // UC-07 Aset (otorisasi dijalankan sebelum berkas ditulis ke disk)
  router.get('/projects/:id/assets', inProject, handle(async (req, res) => send(res, await assets.list(req.params.id))));
  router.post('/projects/:id/assets', inProject, requireRole('klien'), uploadSingle, handle(async (req, res) => {
    const fields = v.uploadFields.safeParse(req.body || {});
    if (!fields.success) {
      // Berkas sudah tersimpan oleh multer, buang bila field lain tidak valid.
      await fileStorage.remove(req.file.filename);
      return res.status(400).json({ success: false, code: 'VALIDATION_ERROR', message: fields.error.issues[0].message });
    }
    return send(res, await assets.upload(req.params.id, req.file, fields.data, req.user), 'Aset berhasil diunggah.', 201);
  }));
  router.get('/assets/:id/download', onChild(assets), handle(async (req, res) => {
    const filePath = await assets.downloadPath(req.resource);
    res.type('application/octet-stream');
    res.download(filePath, req.resource.nama_berkas, { dotfiles: 'allow' });
  }));
  router.patch('/assets/:id/status', requireAuth, studio, id, validate(v.assetStatus), handle(async (req, res) =>
    send(res, await assets.setStatus(req.params.id, req.body.status), 'Status aset diperbarui.')));
  router.delete('/assets/:id', onChild(assets), handle(async (req, res) => {
    await assets.remove(req.resource, req.user);
    send(res, null, 'Aset dihapus.');
  }));

  // UC-08, 09, 10 Revisi
  router.get('/projects/:id/revisions', inProject, query(v.revisionQuery), handle(async (req, res) =>
    send(res, await revisions.list(req.params.id, req.filters))));
  router.post('/projects/:id/revisions', requireAuth, requireRole('klien'), id, loadProject, owner, validate(v.createRevision),
    handle(async (req, res) =>
      send(res, await revisions.submit(req.project, req.body, req.user), 'Revisi berhasil diajukan.', 201)));
  router.get('/projects/:id/revision-history', inProject, handle(async (req, res) =>
    send(res, await revisions.projectHistory(req.params.id))));
  router.get('/revisions/:id', onChild(revisions), handle(async (req, res) => send(res, await revisions.detail(req.resource))));
  router.patch('/revisions/:id/status', requireAuth, studio, id, validate(v.revisionStatus), handle(async (req, res) =>
    send(res, await revisions.changeStatus(req.params.id, req.body, req.user), 'Status revisi diperbarui.')));

  router.get('/notifications', requireAuth, handle(async (req, res) =>
    send(res, await notifications.findByUser(req.user.id_pengguna))));

  router.patch('/notifications/:id/read', requireAuth, id, handle(async (req, res) => {
    const notification = await notifications.markAsRead(
      req.params.id,
      req.user.id_pengguna
    );

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notifikasi tidak ditemukan.',
      });
    }

    send(res, notification, 'Notifikasi ditandai sudah dibaca.');
  }));

  return router;
}

module.exports = { createProjectModuleRoutes };
