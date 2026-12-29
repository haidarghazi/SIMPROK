// Menjalankan schema.sql lalu semua file di database/migrations (urut nama).
// Aman dijalankan berulang: seluruh perintah memakai CREATE ... IF NOT EXISTS.
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { pool } = require('../src/config/db');

async function run() {
  const files = [
    path.join(__dirname, 'schema.sql'),
    ...fs
      .readdirSync(path.join(__dirname, 'migrations'))
      .filter((f) => f.endsWith('.sql'))
      .sort()
      .map((f) => path.join(__dirname, 'migrations', f)),
  ];

  for (const file of files) {
    await pool.query(fs.readFileSync(file, 'utf8'));
    console.log(`OK  ${path.relative(__dirname, file)}`);
  }
  console.log('Migrasi database selesai.');
}

run()
  .catch((err) => {
    console.error('Migrasi gagal:', err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
