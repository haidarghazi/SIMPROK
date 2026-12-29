
const { createBillingService } = require('./services/billingService');
const { createBillingRoutes } = require('./routes/billingRoutes');

function createBillingModule(deps = {}) {
  const billingRepository =
    deps.billingRepository || require('./repositories/billingRepository');

  const projectRepository =
    deps.projectRepository || require('./repositories/projectRepository');

  const notificationRepository =
    deps.notificationRepository || require('./repositories/notificationRepository');

  const fileStorage =
    deps.fileStorage || require('./services/fileStorage');

  const billing = createBillingService({
    billingRepository,
    projectRepository,
    fileStorage,
    notificationRepository,
  });

  return createBillingRoutes({ billing });
}

module.exports = { createBillingModule };
