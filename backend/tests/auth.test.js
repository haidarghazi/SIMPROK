const request = require('supertest');
const bcrypt = require('bcrypt');
const express = require('express');
const { createApp } = require('../src/app');
const { requireAuth, requireClientOwnership } = require('../src/middleware/auth');

function buildMockUserRepo(users) {
  return {
    findByEmailWithPassword: jest.fn(async (email) =>
      users.find((u) => u.email.toLowerCase() === email.toLowerCase()) || null
    ),
    findById: jest.fn(async (id) =>
      users.find((u) => Number(u.id_pengguna) === Number(id)) || null
    ),
  };
}

describe('SIMPROK Auth & Otorisasi (UT-01, UT-02, UT-03)', () => {
  let app;
  let mockUsers;

  const sampleProjects = [
    { id_proyek: 101, id_klien: 10, nama: 'Rebranding Nusantara Coffee' },
    { id_proyek: 102, id_klien: 20, nama: 'Aktivasi IG PT Sinar Properti' },
  ];

  beforeAll(async () => {
    const hash = await bcrypt.hash('Password123!', 4);
    mockUsers = [
      {
        id_pengguna: 1,
        nama: 'Mumtaaz Abdurrahman',
        email: 'mumtaaz@saungdigital.id',
        password_hash: hash,
        role: 'admin',
        status_aktif: true,
        id_klien: null,
      },
      {
        id_pengguna: 2,
        nama: 'Lutfi Hanif',
        email: 'lutfi@saungdigital.id',
        password_hash: hash,
        role: 'tim',
        status_aktif: true,
        id_klien: null,
      },
      {
        id_pengguna: 3,
        nama: 'Rina Wijaya',
        email: 'klien@nusantaracoffee.id',
        password_hash: hash,
        role: 'klien',
        status_aktif: true,
        id_klien: 10,
        nama_instansi: 'Nusantara Coffee',
      },
      {
        id_pengguna: 4,
        nama: 'Akun Nonaktif',
        email: 'nonaktif@saungdigital.id',
        password_hash: hash,
        role: 'tim',
        status_aktif: false,
        id_klien: null,
      },
    ];

    app = createApp({
      userRepository: buildMockUserRepo(mockUsers),
      mountExtraRoutes: (expressApp) => {
        // Simulasi endpoint modul Proyek untuk memverifikasi UT-03
        const demoRouter = express.Router();
        demoRouter.get(
          '/:id',
          requireAuth,
          requireClientOwnership((req) => {
            const project = sampleProjects.find(
              (p) => Number(p.id_proyek) === Number(req.params.id)
            );
            return project ? project.id_klien : null;
          }),
          (req, res) => {
            const project = sampleProjects.find(
              (p) => Number(p.id_proyek) === Number(req.params.id)
            );
            return res.status(200).json({ success: true, data: project });
          }
        );
        expressApp.use('/api/test-projects', demoRouter);
      },
    });
  });

  test('UT-01: Login dengan email dan kata sandi benar menghasilkan JWT dan membaca peran', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'mumtaaz@saungdigital.id',
      password: 'Password123!',
      portal: 'studio',
      rememberMe: true,
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toBeTruthy();
    expect(res.body.data.tokenType).toBe('Bearer');
    expect(res.body.data.user.role).toBe('admin');
    expect(res.body.data.redirectTo).toBe('/dasbor-admin');
    expect(res.body.data.user.password_hash).toBeUndefined();
  });

  test('UT-02: Login dengan kata sandi salah ditolak dengan pesan kesalahan', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'mumtaaz@saungdigital.id',
      password: 'SalahPassword!',
    });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe('INVALID_CREDENTIALS');
    expect(res.body.message).toMatch(/email atau kata sandi salah/i);
  });

  test('Login ditolak jika akun klien mencoba masuk lewat tab Tim Studio / Admin', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'klien@nusantaracoffee.id',
      password: 'Password123!',
      portal: 'studio',
    });

    expect(res.status).toBe(403);
    expect(res.body.code).toBe('PORTAL_MISMATCH');
  });

  test('Login ditolak jika akun admin mencoba masuk lewat tab Portal Klien', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'mumtaaz@saungdigital.id',
      password: 'Password123!',
      portal: 'klien',
    });

    expect(res.status).toBe(403);
    expect(res.body.code).toBe('PORTAL_MISMATCH');
  });

  test('Login ditolak jika akun dinonaktifkan', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'nonaktif@saungdigital.id',
      password: 'Password123!',
    });

    expect(res.status).toBe(403);
    expect(res.body.code).toBe('ACCOUNT_INACTIVE');
  });

  test('GET /api/auth/me mengembalikan data pengguna dari token valid', async () => {
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'klien@nusantaracoffee.id',
      password: 'Password123!',
      portal: 'klien',
    });

    const token = loginRes.body.data.accessToken;
    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.role).toBe('klien');
    expect(meRes.body.data.user.id_klien).toBe(10);
    expect(meRes.body.data.redirectTo).toBe('/portal-klien');
  });

  test('GET /api/auth/me tanpa token mengembalikan 401', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  test('UT-03: Klien membuka proyek milik klien lain ditolak (403)', async () => {
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'klien@nusantaracoffee.id',
      password: 'Password123!',
      portal: 'klien',
    });
    const token = loginRes.body.data.accessToken;

    // Proyek milik sendiri (id_klien: 10) -> diizinkan
    const ownRes = await request(app)
      .get('/api/test-projects/101')
      .set('Authorization', `Bearer ${token}`);
    expect(ownRes.status).toBe(200);

    // Proyek milik klien lain (id_klien: 20) -> ditolak 403
    const otherRes = await request(app)
      .get('/api/test-projects/102')
      .set('Authorization', `Bearer ${token}`);
    expect(otherRes.status).toBe(403);
    expect(otherRes.body.code).toBe('FORBIDDEN_CLIENT_RESOURCE');
  });
});
