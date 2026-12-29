const { createDashboardService } = require('./services/dashboardService');
const { createDashboardRoutes } = require('./routes/dashboardRoutes');

function createDashboardModule(deps = {}) {
  const dashboardRepository =
    deps.dashboardRepository || require('./repositories/dashboardRepository');

  const dashboard = createDashboardService({
    dashboardRepository,
  });

  return createDashboardRoutes({ dashboard });
}

module.exports = { createDashboardModule };
