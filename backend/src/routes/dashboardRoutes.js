const express = require('express');
const { requireAuth, requireRole } = require('../middleware/auth');

const handle = (fn) => async (req, res, next) => {
  try {
    await fn(req, res);
  } catch (err) {
    next(err);
  }
};

const send = (res, data) =>
  res.status(200).json({
    success: true,
    data,
  });

function createDashboardRoutes({ dashboard }) {
  const router = express.Router();
  // UC-17: laporan dan dasbor hanya untuk Admin/Owner.
  const studio = [requireAuth, requireRole('admin')];

  // UC-17: Ringkasan dashboard
  router.get('/dashboard', ...studio, handle(async (_req, res) => {
    send(res, await dashboard.getDashboard());
  }));

  // Aktivitas terbaru
  router.get('/dashboard/activities', ...studio, handle(async (_req, res) => {
    send(res, await dashboard.getActivities());
  }));

  // Proyek prioritas
  router.get('/dashboard/priorities', ...studio, handle(async (_req, res) => {
    send(res, await dashboard.getPriorities());
  }));

  return router;
}

module.exports = { createDashboardRoutes };
