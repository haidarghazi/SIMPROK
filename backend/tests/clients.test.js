const request = require('supertest');
const { createApp } = require('../src/app');
const { signAccessToken } = require('../src/utils/jwt');

describe('UC-03 Manajemen Data Klien', () => {
  const adminToken = signAccessToken({
    sub: 1,
    nama: 'Admin',
    email: 'admin@saungdigital.id',
    role: 'admin',
    id_klien: null,
  });

  const clientToken = signAccessToken({
    sub: 3,
    nama: 'Klien',
    email: 'klien@test.id',
    role: 'klien',
    id_klien: 10,
  });

  function createClientRepo() {
    const store = [];
    let seq = 1;

    return {
      findAll: jest.fn(async () => store),
      findById: jest.fn(async (id) => store.find((c) => Number(c.id_klien) === Number(id)) || null),
      findProjectHistoryByClientId: jest.fn(async () => []),
      createClient: jest.fn(async (data) => {
        const created = { id_klien: seq++, ...data };
        store.push(created);
        return created;
      }),
      updateClient: jest.fn(async (id, updates) => {
        const idx = store.findIndex((c) => Number(c.id_klien) === Number(id));
        if (idx === -1) return null;
        store[idx] = { ...store[idx], ...updates };
        return store[idx];
      }),
    };
  }

  test('Klien tidak boleh mengakses /api/clients (403)', async () => {
    const app = createApp({ clientRepository: createClientRepo() });
    const res = await request(app)
      .get('/api/clients')
      .set('Authorization', `Bearer ${clientToken}`);

    expect(res.status).toBe(403);
  });

  test('Admin dapat membuat, memperbarui, dan melihat detail riwayat proyek klien', async () => {
    const app = createApp({ clientRepository: createClientRepo() });

    const createRes = await request(app)
      .post('/api/clients')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        nama_klien: 'Rina Wijaya',
        nama_instansi: 'Nusantara Coffee',
        kategori_klien: 'umkm',
        email_kontak: 'rina@nusantaracoffee.id',
        no_hp: '+628123456789',
        alamat: 'Depok',
      });

    expect(createRes.status).toBe(201);
    const idKlien = createRes.body.data.id_klien;

    const detailRes = await request(app)
      .get(`/api/clients/${idKlien}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(detailRes.status).toBe(200);
    expect(detailRes.body.data.riwayat_proyek).toEqual([]);

    const updateRes = await request(app)
      .put(`/api/clients/${idKlien}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ kategori_klien: 'korporat' });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.kategori_klien).toBe('korporat');
  });

  test('Validasi menolak kategori klien yang tidak dikenal (400)', async () => {
    const app = createApp({ clientRepository: createClientRepo() });
    const res = await request(app)
      .post('/api/clients')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        nama_klien: 'Test',
        kategori_klien: 'tidak_valid',
        no_hp: '08123456',
      });

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });
});
