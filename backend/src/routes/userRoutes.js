const express = require('express');
const { validate } = require('../middleware/validate');
const { requireAuth, requireRole } = require('../middleware/auth');
const {
  createUserSchema,
  updateUserSchema,
  updateUserStatusSchema,
  idParamSchema,
} = require('../validators/userValidator');

function createUserRoutes(userController) {
  const router = express.Router();

  // UC-02: Seluruh endpoint manajemen pengguna khusus Admin / Owner
  router.use(requireAuth, requireRole('admin'));

  router.get('/', userController.list);
  router.get('/:id', validate(idParamSchema, 'params'), userController.detail);
  router.post('/', validate(createUserSchema), userController.create);
  router.put(
    '/:id',
    validate(idParamSchema, 'params'),
    validate(updateUserSchema),
    userController.update
  );
  router.patch(
    '/:id/status',
    validate(idParamSchema, 'params'),
    validate(updateUserStatusSchema),
    userController.updateStatus
  );

  return router;
}

module.exports = { createUserRoutes };
