function createUserController(userService) {
  async function list(req, res, next) {
    try {
      const { role, search, status_aktif: statusAktifQuery } = req.query;
      let statusAktif;
      if (statusAktifQuery === 'true') statusAktif = true;
      if (statusAktifQuery === 'false') statusAktif = false;

      const users = await userService.listUsers({ role, search, statusAktif });
      return res.status(200).json({
        success: true,
        data: users,
      });
    } catch (err) {
      return next(err);
    }
  }

  async function detail(req, res, next) {
    try {
      const user = await userService.getUserById(req.params.id);
      return res.status(200).json({
        success: true,
        data: user,
      });
    } catch (err) {
      return next(err);
    }
  }

  async function create(req, res, next) {
    try {
      const user = await userService.createUser(req.body);
      return res.status(201).json({
        success: true,
        message: 'Akun pengguna berhasil dibuat.',
        data: user,
      });
    } catch (err) {
      return next(err);
    }
  }

  async function update(req, res, next) {
    try {
      const user = await userService.updateUser(req.params.id, req.body);
      return res.status(200).json({
        success: true,
        message: 'Data pengguna berhasil diperbarui.',
        data: user,
      });
    } catch (err) {
      return next(err);
    }
  }

  async function updateStatus(req, res, next) {
    try {
      const user = await userService.setUserStatus(
        req.params.id,
        req.body.status_aktif,
        req.user.id_pengguna
      );
      return res.status(200).json({
        success: true,
        message: req.body.status_aktif
          ? 'Akun pengguna berhasil diaktifkan.'
          : 'Akun pengguna berhasil dinonaktifkan.',
        data: user,
      });
    } catch (err) {
      return next(err);
    }
  }

  return { list, detail, create, update, updateStatus };
}

module.exports = { createUserController };
