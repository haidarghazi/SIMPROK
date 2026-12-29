const env = require('./config/env');
const { checkDatabaseConnection } = require('./config/db');
const { createApp } = require('./app');

async function startServer() {
  const app = createApp();

  try {
    await checkDatabaseConnection();
    console.log('Koneksi PostgreSQL berhasil.');
  } catch (err) {
    console.warn(
      '[PERINGATAN] Gagal terhubung ke PostgreSQL saat startup:',
      err.message,
      '\nPastikan PostgreSQL berjalan dan DATABASE_URL pada .env sudah benar.'
    );
  }

  app.listen(env.port, () => {
    console.log(`SIMPROK API berjalan di http://localhost:${env.port}`);
  });
}

startServer();
