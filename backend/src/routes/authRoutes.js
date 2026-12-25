const express = require('express');
const { validate } = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');
const { loginSchema } = require('../validators/authValidator');

function createAuthRoutes(authController) {
  const router = express.Router();

  // UC-01: Login & Autentikasi
  router.post('/login', validate(loginSchema), authController.login);

  // Cek sesi aktif dari JWT
  router.get('/me', requireAuth, authController.me);

  // Logout (stateless JWT)
  router.post('/logout', requireAuth, authController.logout);

  return router;
}

module.exports = { createAuthRoutes };
