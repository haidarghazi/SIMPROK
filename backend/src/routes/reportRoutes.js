
const express = require('express');
const { requireAuth, requireRole } = require('../middleware/auth');

function createReportRoutes(reportController) {
  const router = express.Router();

  router.get(
    '/reports',
    requireAuth,
    requireRole('admin'),
    reportController.getReport
  );

  return router;
}

module.exports = { createReportRoutes };
