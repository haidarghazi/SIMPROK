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

    const refs = { users: {}, clients: {}, anggotaId: null };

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
      refs.users[normalizedEmail] = idPengguna;

      if (role === 'admin') {
        await client.query(
          `INSERT INTO admin_owner (id_pengguna, jabatan, no_hp)
           VALUES ($1, $2, $3)
           ON CONFLICT (id_pengguna)
           DO UPDATE SET jabatan = EXCLUDED.jabatan, no_hp = EXCLUDED.no_hp`,
          [idPengguna, item.detail.jabatan, item.detail.no_hp]
        );
      } else if (role === 'tim') {
        const timRes = await client.query(
          `INSERT INTO anggota_tim (id_pengguna, posisi, spesialisasi, no_hp)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (id_pengguna)
           DO UPDATE SET posisi = EXCLUDED.posisi, spesialisasi = EXCLUDED.spesialisasi, no_hp = EXCLUDED.no_hp
           RETURNING id_anggota`,
          [idPengguna, item.detail.posisi, item.detail.spesialisasi, item.detail.no_hp]
        );
        refs.anggotaId = timRes.rows[0].id_anggota;
      } else if (role === 'klien') {
        const klienRes = await client.query(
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
             catatan = EXCLUDED.catatan
           RETURNING id_klien`,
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
        refs.clients[normalizedEmail] = klienRes.rows[0].id_klien;
      }
    }

    // Seed proyek, tugas, revisi, dan tagihan demo secara idempoten untuk alur pengujian
    const rinaClientId = refs.clients['klien@nusantaracoffee.id'];
    const rinaUserId = refs.users['klien@nusantaracoffee.id'];
    const budiClientId = refs.clients['budi@sinarproperti.co.id'];
    const adminUserId = refs.users['admin@saungdigital.id'];

    async function ensureProject({ id_klien, nama_proyek, deskripsi, jenis_layanan, status, tenggat, nilai_kontrak, tasks = [] }) {
      const existing = await client.query(
        'SELECT id_proyek FROM proyek WHERE id_klien = $1 AND nama_proyek = $2 LIMIT 1',
        [id_klien, nama_proyek]
      );
      if (existing.rowCount > 0) return existing.rows[0].id_proyek;

      const briefRes = await client.query(
        `INSERT INTO brief_proyek (id_klien, judul, jenis_layanan, kebutuhan, lingkup, anggaran, deadline, dibuat_oleh)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING id_brief`,
        [
          id_klien,
          `Brief ${nama_proyek}`,
          jenis_layanan,
          deskripsi,
          'Riset, konsep visual, prototipe, dan finalisasi aset.',
          nilai_kontrak,
          tenggat,
          adminUserId,
        ]
      );

      const projRes = await client.query(
        `INSERT INTO proyek (id_klien, id_brief, nama_proyek, deskripsi, jenis_layanan, status, tanggal_mulai, tenggat, nilai_kontrak)
         VALUES ($1, $2, $3, $4, $5, $6, '2026-12-01', $7, $8)
         RETURNING id_proyek`,
        [id_klien, briefRes.rows[0].id_brief, nama_proyek, deskripsi, jenis_layanan, status, tenggat, nilai_kontrak]
      );
      const idProyek = projRes.rows[0].id_proyek;

      for (const task of tasks) {
        await client.query(
          `INSERT INTO tugas (id_proyek, id_anggota, judul, status, tenggat, selesai_pada)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            idProyek,
            refs.anggotaId,
            task.judul,
            task.status,
            tenggat,
            task.status === 'selesai' ? new Date('2026-12-05T10:00:00Z') : null,
          ]
        );
      }

      return idProyek;
    }

    const rinaActiveProjectId = await ensureProject({
      id_klien: rinaClientId,
      nama_proyek: 'Rebranding & Kemasan Nusantara Coffee',
      deskripsi: 'Pembaruan identitas visual, desain kemasan kopi, dan panduan merek.',
      jenis_layanan: 'Branding & Packaging',
      status: 'berjalan',
      tenggat: '2026-12-30',
      nilai_kontrak: 45000000,
      tasks: [
        { judul: 'Riset & Wireframe Konsep', status: 'selesai' },
        { judul: 'Design System & Palet Warna', status: 'selesai' },
        { judul: 'Desain Kemasan 3 Varian', status: 'berjalan' },
        { judul: 'Finalisasi Aset Cetak', status: 'terjadwal' },
      ],
    });

    await ensureProject({
      id_klien: rinaClientId,
      nama_proyek: 'Microsite Katalog Produk Nusantara Coffee',
      deskripsi: 'Desain final microsite katalog produk kopi spesialti siap rilis.',
      jenis_layanan: 'UI/UX & Web Design',
      status: 'menunggu_persetujuan',
      tenggat: '2026-12-28',
      nilai_kontrak: 30000000,
      tasks: [
        { judul: 'Arsitektur Informasi Katalog', status: 'selesai' },
        { judul: 'Desain Hi-Fi Desktop & Mobile', status: 'selesai' },
        { judul: 'Prototipe Interaktif & QA', status: 'selesai' },
      ],
    });

    const budiProjectId = await ensureProject({
      id_klien: budiClientId,
      nama_proyek: 'Kampanye Digital Q4 PT Sinar Properti',
      deskripsi: 'Materi kampanye media sosial dan landing page peluncuran klaster baru.',
      jenis_layanan: 'Digital Campaign',
      status: 'berjalan',
      tenggat: '2026-12-31',
      nilai_kontrak: 60000000,
      tasks: [
        { judul: 'Konsep Kreatif Kampanye', status: 'selesai' },
        { judul: 'Produksi Visual Carousel & Banner', status: 'berjalan' },
      ],
    });

    const existingRev = await client.query(
      'SELECT 1 FROM revisi WHERE id_proyek = $1 LIMIT 1',
      [rinaActiveProjectId]
    );
    if (existingRev.rowCount === 0) {
      const revRes = await client.query(
        `INSERT INTO revisi (id_proyek, nomor_revisi, judul, deskripsi, layar_terkait, status, tenggat, id_pemohon)
         VALUES ($1, 1, $2, $3, $4, 'baru', '2026-12-26', $5)
         RETURNING id_revisi`,
        [
          rinaActiveProjectId,
          'Penyesuaian Kontras Tombol & Ukuran Logo Header',
          'Mohon perbesar ukuran logo Nusantara Coffee sekitar 15% agar lebih jelas terbaca pada bilah navigasi.',
          'Portal Klien - Header & Kemasan',
          rinaUserId,
        ]
      );
      await client.query(
        `INSERT INTO revisi_riwayat (id_revisi, status_baru, id_pengubah, catatan)
         VALUES ($1, 'baru', $2, 'Revisi awal diajukan klien')`,
        [revRes.rows[0].id_revisi, rinaUserId]
      );
    }

    await client.query(
      `INSERT INTO tagihan (id_proyek, nomor_faktur, keterangan, nominal, tanggal_terbit, tanggal_jatuh_tempo, status, dibuat_oleh)
       VALUES
         ($1, 'INV-2026-089', 'Termin 2 (50%) Rebranding & Kemasan', 25000000, '2026-12-01', '2026-12-30', 'belum_lunas', $2),
         ($1, 'INV-2026-071', 'Uang Muka (30%) Rebranding & Kemasan', 13500000, '2026-11-10', '2026-11-25', 'lunas', $2),
         ($3, 'INV-2026-090', 'Uang Muka (30%) Kampanye Digital Q4', 18000000, '2026-12-05', '2026-12-31', 'belum_lunas', $2)
       ON CONFLICT (nomor_faktur) DO NOTHING`,
      [rinaActiveProjectId, adminUserId, budiProjectId]
    );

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
