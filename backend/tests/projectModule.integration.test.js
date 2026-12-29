/**
 * Uji integrasi ke PostgreSQL asli. Hanya jalan bila TEST_DATABASE_URL diisi.
 * PERINGATAN: seluruh tabel pada database tersebut DIKOSONGKAN.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');

const url = process.env.TEST_DATABASE_URL;
if (url) {
  process.env.DATABASE_URL = url;
  process.env.UPLOAD_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'simprok-up-'));
  process.env.MAX_UPLOAD_MB = '1';
}

const request = require('supertest');

(url ? describe : describe.skip)('Integrasi modul proyek', () => {
  let app;
  let pool;
  const t = {};
  const ids = {};
  const call = (method, route, who) => request(app)[method](route).set('Authorization', `Bearer ${t[who]}`);
  const stored = () => fs.readdirSync(process.env.UPLOAD_DIR).length;

  beforeAll(async () => {
    ({ pool } = require('../src/config/db'));
    const { createApp } = require('../src/app');
    const { signAccessToken } = require('../src/utils/jwt');
    await pool.query(fs.readFileSync(path.join(__dirname, '../database/schema.sql'), 'utf8'));
    await pool.query('TRUNCATE notifikasi, proyek, brief_proyek, klien, anggota_tim, admin_owner, pengguna RESTART IDENTITY CASCADE');
    app = createApp();

    for (const [key, role] of [['admin', 'admin'], ['tim', 'tim'], ['a', 'klien'], ['b', 'klien']]) {
      const { rows } = await pool.query(
        `INSERT INTO pengguna (nama, email, password_hash, role) VALUES ($1, $2, 'x', $3) RETURNING id_pengguna`,
        [key, `${key}@test.id`, role]
      );
      const sub = rows[0].id_pengguna;
      let idKlien = null;
      if (role === 'klien') {
        const res = await pool.query(
          `INSERT INTO klien (id_pengguna, nama_klien, no_hp) VALUES ($1, $2, '0800000') RETURNING id_klien`,
          [sub, key]
        );
        idKlien = res.rows[0].id_klien;
        ids[key] = idKlien;
      }
      if (role === 'tim') {
        const res = await pool.query('INSERT INTO anggota_tim (id_pengguna) VALUES ($1) RETURNING id_anggota', [sub]);
        ids.anggota = res.rows[0].id_anggota;
      }
      t[key] = signAccessToken({ sub, nama: key, email: `${key}@test.id`, role, id_klien: idKlien });
    }
  });

  afterAll(() => pool.end());

  test('UC-04/05 brief lalu proyek', async () => {
    const brief = await call('post', '/api/briefs', 'tim').send({
      id_klien: ids.a, judul: 'Rebranding', jenis_layanan: 'Branding', kebutuhan: 'Logo baru',
      lingkup: 'Logo dan panduan', anggaran: 85000000, deadline: '2026-12-09',
    });
    expect(brief.status).toBe(201);
    expect(brief.body.data).toMatchObject({ anggaran: 85000000, deadline: '2026-12-09' });
    ids.brief = brief.body.data.id_brief;

    expect((await call('post', '/api/briefs', 'a').send({})).status).toBe(403);
    expect((await call('post', '/api/projects', 'tim').send({ nama_proyek: 'X1' })).status).toBe(400);
    const wrong = await call('post', '/api/projects', 'tim').send({ id_klien: ids.b, id_brief: ids.brief, nama_proyek: 'Salah' });
    expect(wrong.body.code).toBe('INVALID_BRIEF');

    const project = await call('post', '/api/projects', 'tim').send({ id_klien: ids.a, id_brief: ids.brief, nama_proyek: 'PT Nusantara' });
    expect(project.status).toBe(201);
    expect(project.body.data).toMatchObject({ status: 'terjadwal', progres: 0 });
    ids.project = project.body.data.id_proyek;

    expect((await call('delete', `/api/briefs/${ids.brief}`, 'tim')).status).toBe(409);
    expect((await call('put', `/api/projects/${ids.project}`, 'tim').send({ id_klien: ids.b })).status).toBe(409);
  });

  test('UT-03 klien hanya melihat proyeknya', async () => {
    expect((await call('get', `/api/projects/${ids.project}`, 'a')).status).toBe(200);
    for (const route of ['', '/discussions', '/assets', '/revisions', '/revision-history']) {
      expect((await call('get', `/api/projects/${ids.project}${route}`, 'b')).status).toBe(403);
    }
    expect((await call('get', `/api/projects?id_klien=${ids.a}`, 'b')).body.data).toEqual([]);
    expect((await call('get', '/api/projects/999', 'admin')).status).toBe(404);
  });

  test('UC-06 tugas dan progres', async () => {
    const base = `/api/projects/${ids.project}/tasks`;
    const one = await call('post', base, 'tim').send({ judul: 'Riset', id_anggota: ids.anggota });
    expect(one.body.data.nama_anggota).toBe('tim');
    await call('post', base, 'tim').send({ judul: 'Prototipe' });
    expect((await call('post', base, 'tim').send({ judul: 'Gagal', id_anggota: 999 })).status).toBe(400);
    const done = await call('put', `/api/tasks/${one.body.data.id_tugas}`, 'tim').send({ status: 'selesai' });
    expect(done.body.data.selesai_pada).toBeTruthy();
    const project = await call('get', `/api/projects/${ids.project}`, 'a');
    expect(project.body.data).toMatchObject({ progres: 50, total_tugas: 2 });
    expect(project.body.data.tim_proyek).toHaveLength(1);
  });

  test('UC-13 diskusi', async () => {
    const base = `/api/projects/${ids.project}/discussions`;
    const first = await call('post', base, 'a').send({ isi: 'Warna sudah pas' });
    await call('post', base, 'tim').send({ isi: 'Siap' });
    expect((await call('post', base, 'a').send({ isi: '   ' })).status).toBe(400);
    const list = await call('get', base, 'a');
    expect(list.body.data.map((m) => m.isi)).toEqual(['Warna sudah pas', 'Siap']);
    const newer = await call('get', `${base}?after_id=${first.body.data.id_pesan}`, 'a');
    expect(newer.body.data).toHaveLength(1);
    expect((await call('delete', `/api/discussions/${first.body.data.id_pesan}`, 'tim')).status).toBe(403);
    expect((await call('delete', `/api/discussions/${first.body.data.id_pesan}`, 'b')).status).toBe(403);
  });

  test('UC-07 unggah dan validasi aset', async () => {
    const base = `/api/projects/${ids.project}/assets`;
    const pdf = Buffer.from('%PDF-1.7 contoh');
    const ok = await call('post', base, 'a').field('jenis_aset', 'logo').attach('berkas', pdf, 'Profil — é.pdf');
    expect(ok.status).toBe(201);
    expect(ok.body.data).toMatchObject({ nama_berkas: 'Profil — é.pdf', status: 'ditinjau', jenis_aset: 'logo' });
    expect(ok.body.data.nama_simpan).toBeUndefined();

    expect((await call('post', base, 'a').attach('berkas', Buffer.from('MZ'), 'virus.exe')).status).toBe(400);
    expect((await call('post', base, 'a').attach('berkas', Buffer.from('palsu'), 'a.png')).status).toBe(400);
    expect((await call('post', base, 'a').attach('berkas', Buffer.alloc(1024 * 1024 + 1), 'big.zip')).status).toBe(413);
    expect((await call('post', base, 'a').field('jenis_aset', 'video').attach('berkas', pdf, 'x.pdf')).status).toBe(400);
    expect((await call('post', base, 'b').attach('berkas', pdf, 'x.pdf')).status).toBe(403);
    expect((await call('post', base, 'a')).body.code).toBe('FILE_REQUIRED');
    expect(stored()).toBe(1);

    const id = ok.body.data.id_aset;
    const download = await call('get', `/api/assets/${id}/download`, 'a');
    expect(download.status).toBe(200);
    expect(download.headers['content-disposition']).toMatch(/^attachment/);
    expect((await call('get', `/api/assets/${id}/download`, 'b')).status).toBe(403);
    expect((await call('patch', `/api/assets/${id}/status`, 'a').send({ status: 'diterima' })).status).toBe(403);
    expect((await call('patch', `/api/assets/${id}/status`, 'tim').send({ status: 'diterima' })).status).toBe(200);
    expect((await call('delete', `/api/assets/${id}`, 'a')).status).toBe(403);
  });

  test('UC-08/09/10 revisi dan riwayat', async () => {
    const base = `/api/projects/${ids.project}/revisions`;
    const body = { judul: 'Perbesar logo', deskripsi: 'Logo header diperbesar 15%' };
    expect((await call('post', base, 'a').send(body)).body.code).toBe('PROJECT_NOT_OPEN');
    await call('put', `/api/projects/${ids.project}`, 'tim').send({ status: 'berjalan' });
    expect((await call('post', base, 'tim').send(body)).status).toBe(403);
    expect((await call('post', base, 'b').send(body)).status).toBe(403);

    const [r1, r2] = await Promise.all([call('post', base, 'a').send(body), call('post', base, 'a').send(body)]);
    expect([r1.body.data.nomor_revisi, r2.body.data.nomor_revisi].sort()).toEqual([1, 2]);
    expect(r1.body.data.status).toBe('baru');
    expect((await call('get', '/api/notifications', 'admin')).body.data).toHaveLength(2);
    expect((await call('get', '/api/notifications', 'tim')).body.data).toHaveLength(2);

    const route = `/api/revisions/${r1.body.data.id_revisi}`;
    const set = (status, who = 'tim') => call('patch', `${route}/status`, who).send({ status });
    expect((await set('selesai')).status).toBe(409);
    expect((await set('dikerjakan', 'a')).status).toBe(403);
    expect((await set('dikerjakan')).status).toBe(200);
    expect((await set('baru')).status).toBe(409);
    expect((await set('selesai')).status).toBe(200);

    const detail = await call('get', route, 'a');
    expect(detail.body.data.riwayat.map((h) => h.status_baru)).toEqual(['baru', 'dikerjakan', 'selesai']);
    expect((await call('get', route, 'b')).status).toBe(403);
    expect((await call('get', `/api/projects/${ids.project}/revision-history`, 'a')).body.data).toHaveLength(4);
  });

  test('hapus proyek membersihkan berkas; riwayat klien tetap jalan', async () => {
    expect((await call('get', `/api/clients/${ids.a}`, 'admin')).body.data.riwayat_proyek).toHaveLength(1);
    expect((await call('delete', `/api/projects/${ids.project}`, 'tim')).status).toBe(403);
    expect((await call('delete', `/api/projects/${ids.project}`, 'admin')).status).toBe(200);
    expect(stored()).toBe(0);
    expect((await call('delete', `/api/briefs/${ids.brief}`, 'tim')).status).toBe(200);
  });
});
