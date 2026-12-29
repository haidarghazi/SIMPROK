const express = require('express');
const { validate } = require('../middleware/validate');
const { requireAuth, requireRole } = require('../middleware/auth');
const {
  createClientSchema,
  updateClientSchema,
  clientIdParamSchema,
} = require('../validators/clientValidator');

function createClientRoutes(clientController) {
  const router = express.Router();

  // UC-03: Mengelola Data Klien khusus Admin / Owner
  router.use(requireAuth, requireRole('admin'));

  router.get('/', clientController.list);
  router.get('/:id', validate(clientIdParamSchema, 'params'), clientController.detail);
  router.post('/', validate(createClientSchema), clientController.create);
  router.put(
    '/:id',
    validate(clientIdParamSchema, 'params'),
    validate(updateClientSchema),
    clientController.update
  );

  return router;
}

module.exports = { createClientRoutes };
