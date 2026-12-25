const request = require('supertest');
const { createApp } = require('../src/app');
const { signAccessToken } = require('../src/utils/jwt');

describe('UC-02 Manajemen Pengguna & Hak Akses', () => {
  const adminToken = signAccessToken({
    sub: 1,
    nama: 'Admin',
    email: 'admin@saungdigital.id',
    role: 'admin',
    id_klien: null,
  });

  const timToken = signAccessToken({
    sub: 2,
    nama: 'Tim',
    email: 'tim@saungdigital.id',
    role: 'tim',
    id_klien: null,
  });

  function createRepo() {
    const store = [
      {
        id_pengguna: 1,
        nama: 'Admin',
        email: 'admin@saungdigital.id',
        password_hash: 'hash',
        role: 'admin',
        status_aktif: true,
      },
    ];
    let seq = 2;

    return {
      findAll: jest.fn(async () => store.map(({ password_hash, ...u }) => u)),
      findById: jest.fn(async (id) => {
        const found = store.find((u) => Number(u.id_pengguna) === Number(id));
        if (!found) return null;
        const { password_hash, ...u } = found;
        return u;
      }),
      findByEmailWithPassword: jest.fn(
        async (email) => store.find((u) => u.email.toLowerCase() === email.toLowerCase()) || null
      ),
      createUser: jest.fn(async (data) => {
        const created = { id_pengguna: seq++, ...data };
        store.push(created);
        const { password_hash, ...u } = created;
        return u;
      }),
      updateUser: jest.fn(async (id, updates) => {
        const idx = store.findIndex((u) => Number(u.id_pengguna) === Number(id));
        if (idx === -1) return null;
        store[idx] = { ...store[idx], ...updates };
        const { password_hash, ...u } = store[idx];
        return u;
      }),
      updateStatus: jest.fn(async (id, statusAktif) => {
        const idx = store.findIndex((u) => Number(u.id_pengguna) === Number(id));
        if (idx === -1) return null;
        store[idx].status_aktif = statusAktif;
        const { password_hash, ...u } = store[idx];
        return u;
      }),
    };
  }

  test('Non-admin ditolak mengakses /api/users (403)', async () => {
    const app = createApp({ userRepository: createRepo() });
    const res = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${timToken}`);

    expect(res.status).toBe(403);
  });

  test('Admin dapat menambah pengguna baru dan duplikasi email ditolak (409)', async () => {
    const app = createApp({ userRepository: createRepo() });

    const createRes = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        nama: 'Fathuddin Wicaksono',
        email: 'fathuddin@saungdigital.id',
        password: 'Password123!',
        role: 'tim',
        posisi: 'Motion Designer',
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.email).toBe('fathuddin@saungdigital.id');
    expect(createRes.body.data.password_hash).toBeUndefined();

    const dupRes = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        nama: 'Duplikat',
        email: 'fathuddin@saungdigital.id',
        password: 'Password123!',
        role: 'tim',
      });

    expect(dupRes.status).toBe(409);
  });

  test('Admin tidak dapat menonaktifkan akunnya sendiri', async () => {
    const app = createApp({ userRepository: createRepo() });
    const res = await request(app)
      .patch('/api/users/1/status')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status_aktif: false });

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('CANNOT_DEACTIVATE_SELF');
  });
});
