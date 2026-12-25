function createAuthController(authService) {
  async function login(req, res, next) {
    try {
      const result = await authService.login(req.body);
      return res.status(200).json({
        success: true,
        message: 'Login berhasil.',
        data: result,
      });
    } catch (err) {
      return next(err);
    }
  }

  async function me(req, res, next) {
    try {
      const result = await authService.getCurrentUser(req.user.id_pengguna);
      return res.status(200).json({
        success: true,
        message: 'Data sesi berhasil dimuat.',
        data: result,
      });
    } catch (err) {
      return next(err);
    }
  }

  async function logout(_req, res) {
    return res.status(200).json({
      success: true,
      message: 'Logout berhasil. Silakan hapus token sesi di sisi klien.',
    });
  }

  return { login, me, logout };
}

module.exports = { createAuthController };
