require('dotenv').config();

const DEV_JWT_SECRET = 'simprok-dev-secret-saungdigital-2026-change-in-production';
if ((process.env.NODE_ENV || 'development') === 'production' && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET wajib diisi saat NODE_ENV=production.');
}

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  databaseUrl: process.env.DATABASE_URL || '',
  pg: {
    host: process.env.PGHOST || 'localhost',
    port: Number(process.env.PGPORT) || 5432,
    database: process.env.PGDATABASE || 'simprok',
    user: process.env.PGUSER || 'postgres',
    password: process.env.PGPASSWORD || 'postgres',
  },
  uploadDir: process.env.UPLOAD_DIR || require('path').join(__dirname, '../../uploads'),
  maxUploadMb: Number(process.env.MAX_UPLOAD_MB) || 100,
  jwtSecret:
    process.env.JWT_SECRET || DEV_JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  jwtExpiresRemember: process.env.JWT_EXPIRES_REMEMBER || '7d',
  bcryptSaltRounds: Number(process.env.BCRYPT_SALT_ROUNDS) || 10,
};

module.exports = env;
