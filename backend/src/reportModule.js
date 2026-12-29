
const { createReportService } = require('./services/reportService');
const { createReportController } = require('./controllers/reportController');
const { createReportRoutes } = require('./routes/reportRoutes');

function createReportModule(deps = {}) {
  const reportRepository =
    deps.reportRepository || require('./repositories/reportRepository');

  const reportService = createReportService({ reportRepository });
  const reportController = createReportController(reportService);

  return createReportRoutes(reportController);
}

module.exports = { createReportModule };
