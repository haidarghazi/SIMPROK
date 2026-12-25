require('dotenv').config();
const bcrypt = require('bcrypt');
const { pool } = require('../src/config/db');
const env = require('../src/config/env');

const DEMO_USERS = [
  {
    nama: 'Ibrahim Irsyad',
    email: 'admin@saungdigital.id',
    password: 'Password123!',
    role: 'admin',
    detail: {
      jabatan: 'Owner / Founder',
      no_hp: '+6281319261700',
    },
  },
  {
    nama: 'Mumtaaz Abdurrahman',
    email: 'mumtaaz@saungdigital.id',
    password: 'Password123!',
    role: 'admin',
    detail: {
      jabatan: 'Lead Product & Admin Studio',
      no_hp: '+6281200000002',
    },
  },
  {
    nama: 'Lutfi Hanif',
    email: 'lutfi@saungdigital.id',
    password: 'Password123!',
    role: 'tim',
    detail: {
      posisi: 'Brand Designer',
      spesialisasi: 'Logo & Aktivasi Instagram',
      no_hp: '+6281200000003',
    },
  },
  {
    nama: 'Rina Wijaya',
    email: 'klien@nusantaracoffee.id',
    password: 'Password123!',
    role: 'klien',
    detail: {
      nama_klien: 'Rina Wijaya',
      nama_instansi: 'Nusantara Coffee',
      kategori_klien: 'umkm',
      no_hp: '+6281200000004',
      alamat: 'Jl. Margonda Raya No. 12, Depok',
      catatan: 'Klien proyek rebranding & kemasan.',
    },
  },
  {
    nama: 'Budi Santoso',
    email: 'budi@sinarproperti.co.id',
    password: 'Password123!',
    role: 'klien',
    detail: {
      nama_klien: 'Budi Santoso',
      nama_instansi: 'PT Sinar Properti',
      kategori_klien: 'korporat',
      no_hp: '+6281200000005',
      alamat: 'Jl. Sudirman Kav. 45, Jakarta Selatan',
      catatan: 'Klien kampanye digital kuartal ini.',
    },
  },
];

async function seed() {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    for (const item of DEMO_USERS) {
      const normalizedEmail = item.email.toLowerCase();
      const passwordHash = await bcrypt.hash(item.password, env.bcryptSaltRounds);

      const userResult = await client.query(
        `INSERT INTO pengguna (nama, email, password_hash, role, status_aktif)
         VALUES ($1, $2, $3, $4, TRUE)
         ON CONFLICT (email)
         DO UPDATE SET nama = EXCLUDED.nama, role = EXCLUDED.role, password_hash = EXCLUDED.password_hash
         RETURNING id_pengguna, role`,
        [item.nama, normalizedEmail, passwordHash, item.role]
      );

      const { id_pengguna: idPengguna, role } = userResult.rows[0];

      if (role === 'admin') {
        await client.query(
          `INSERT INTO admin_owner (id_pengguna, jabatan, no_hp)
           VALUES ($1, $2, $3)
           ON CONFLICT (id_pengguna)
           DO UPDATE SET jabatan = EXCLUDED.jabatan, no_hp = EXCLUDED.no_hp`,
          [idPengguna, item.detail.jabatan, item.detail.no_hp]
        );
      } else if (role === 'tim') {
        await client.query(
          `INSERT INTO anggota_tim (id_pengguna, posisi, spesialisasi, no_hp)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (id_pengguna)
           DO UPDATE SET posisi = EXCLUDED.posisi, spesialisasi = EXCLUDED.spesialisasi, no_hp = EXCLUDED.no_hp`,
          [idPengguna, item.detail.posisi, item.detail.spesialisasi, item.detail.no_hp]
        );
      } else if (role === 'klien') {
        await client.query(
          `INSERT INTO klien (id_pengguna, nama_klien, nama_instansi, kategori_klien, email_kontak, no_hp, alamat, catatan)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           ON CONFLICT (id_pengguna)
           DO UPDATE SET
             nama_klien = EXCLUDED.nama_klien,
             nama_instansi = EXCLUDED.nama_instansi,
             kategori_klien = EXCLUDED.kategori_klien,
             email_kontak = EXCLUDED.email_kontak,
             no_hp = EXCLUDED.no_hp,
             alamat = EXCLUDED.alamat,
             catatan = EXCLUDED.catatan`,
          [
            idPengguna,
            item.detail.nama_klien,
            item.detail.nama_instansi,
            item.detail.kategori_klien,
            normalizedEmail,
            item.detail.no_hp,
            item.detail.alamat,
            item.detail.catatan,
          ]
        );
      }
    }

    await client.query('COMMIT');
    console.log('Seed data SIMPROK berhasil dijalankan.');
    console.log('Akun demo (password sama: Password123!):');
    DEMO_USERS.forEach((u) => console.log(`  - [${u.role}] ${u.email}`));
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Gagal menjalankan seed:', err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
