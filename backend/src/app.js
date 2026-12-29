
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const env = require('./config/env');

const defaultUserRepository = require('./repositories/userRepository');
const defaultClientRepository = require('./repositories/clientRepository');

const { createAuthService } = require('./services/authService');
const { createUserService } = require('./services/userService');
const { createClientService } = require('./services/clientService');

const { createAuthController } = require('./controllers/authController');
const { createUserController } = require('./controllers/userController');
const { createClientController } = require('./controllers/clientController');

const { createAuthRoutes } = require('./routes/authRoutes');
const { createUserRoutes } = require('./routes/userRoutes');
const { createClientRoutes } = require('./routes/clientRoutes');

const { createProjectModule } = require('./projectModule');
const { createBillingModule } = require('./billingModule');
const { createDashboardModule } = require('./dashboardModule');
const { createReportModule } = require('./reportModule');

const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

function createApp(deps = {}) {
  const app = express();

  const userRepository = deps.userRepository || defaultUserRepository;
  const clientRepository = deps.clientRepository || defaultClientRepository;

  const authService = deps.authService || createAuthService({ userRepository });
  const userService = deps.userService || createUserService({ userRepository });
  const clientService = deps.clientService || createClientService({ clientRepository });

  const authController = createAuthController(authService);
  const userController = createUserController(userService);
  const clientController = createClientController(clientService);

  const allowedOrigins = env.corsOrigin
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin) || allowedOrigins.includes('*')) {
          return callback(null, true);
        }
        return callback(new Error('Origin tidak diizinkan oleh CORS.'));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.status(200).json({
      success: true,
      service: 'SIMPROK API',
      version: '1.0.0',
      module: 'Auth, Pengguna, Brief, Proyek, Tugas, Diskusi, Aset, Revisi, Tagihan & Pembayaran, Dashboard & Laporan',
    });
  });

  app.use('/api/auth', createAuthRoutes(authController));
  app.use('/api/users', createUserRoutes(userController));
  app.use('/api/clients', createClientRoutes(clientController));

  app.use('/api', createProjectModule(deps));
  app.use('/api', createBillingModule(deps));
  app.use('/api', createDashboardModule(deps));
  app.use('/api', createReportModule(deps));

  if (typeof deps.mountExtraRoutes === 'function') {
    deps.mountExtraRoutes(app);
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
