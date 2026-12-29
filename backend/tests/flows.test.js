const request = require('supertest');
const { createApp } = require('../src/app');
const { signAccessToken } = require('../src/utils/jwt');

describe('Alur Revisi, Persetujuan (UC-12), Pembayaran, dan Notifikasi', () => {
  const adminToken = signAccessToken({
    sub: 1,
    nama: 'Ibrahim Irsyad',
    email: 'admin@saungdigital.id',
    role: 'admin',
    id_klien: null,
  });

  const timToken = signAccessToken({
    sub: 2,
    nama: 'Lutfi Hanif',
    email: 'lutfi@saungdigital.id',
    role: 'tim',
    id_klien: null,
  });

  const rinaToken = signAccessToken({
    sub: 3,
    nama: 'Rina Wijaya',
    email: 'klien@nusantaracoffee.id',
    role: 'klien',
    id_klien: 10,
  });

  const budiToken = signAccessToken({
    sub: 4,
    nama: 'Budi Santoso',
    email: 'budi@sinarproperti.co.id',
    role: 'klien',
    id_klien: 20,
  });

  function createStatefulDeps() {
    const projects = [
      {
        id_proyek: 1,
        id_klien: 10,
        nama_proyek: 'Rebranding & Kemasan Nusantara Coffee',
        status: 'berjalan',
      },
      {
        id_proyek: 2,
        id_klien: 10,
        nama_proyek: 'Microsite Katalog Produk Nusantara Coffee',
        status: 'menunggu_persetujuan',
      },
    ];
    const revisions = [];
    const revisionHistory = [];
    const invoices = [
      {
        id_tagihan: 1,
        id_proyek: 1,
        id_klien: 10,
        nomor_faktur: 'INV-2026-089',
        keterangan: 'Termin 2 (50%)',
        nominal: '25000000.00',
        status: 'belum_lunas',
      },
    ];
    const payments = [];
    const notifications = [];
    let revSeq = 1;
    let histSeq = 1;
    let paySeq = 1;
    let notifSeq = 1;

    const projectRepository = {
      findById: jest.fn(async (id) => projects.find((p) => p.id_proyek === Number(id)) || null),
      approve: jest.fn(async (id, { catatan, nama_pengguna }) => {
        const proj = projects.find((p) => p.id_proyek === Number(id));
        if (!proj || proj.status !== 'menunggu_persetujuan') return null;
        proj.status = 'disetujui';
        notifications.push({
          id_notifikasi: notifSeq++,
          id_pengguna: 1,
          id_proyek: proj.id_proyek,
          tipe: 'persetujuan_proyek',
          pesan: `Hasil akhir proyek "${proj.nama_proyek}" disetujui oleh ${nama_pengguna}.${catatan ? ` Catatan: ${catatan}` : ''}`,
          dibaca: false,
        });
        return proj;
      }),
    };

    const revisionRepository = {
      findByProject: jest.fn(async (idProyek) =>
        revisions.filter((r) => r.id_proyek === Number(idProyek))
      ),
      findById: jest.fn(async (id) => revisions.find((r) => r.id_revisi === Number(id)) || null),
      findHistory: jest.fn(async (id) =>
        revisionHistory.filter((h) => h.id_revisi === Number(id))
      ),
      create: jest.fn(async (data) => {
        const idRevisi = revSeq++;
        const row = {
          id_revisi: idRevisi,
          id_proyek: data.id_proyek,
          nomor_revisi: revisions.filter((r) => r.id_proyek === data.id_proyek).length + 1,
          judul: data.judul,
          deskripsi: data.deskripsi,
          layar_terkait: data.layar_terkait || null,
          status: 'baru',
          id_pemohon: data.id_pemohon,
        };
        revisions.push(row);
        revisionHistory.push({
          id_riwayat: histSeq++,
          id_revisi: idRevisi,
          status_lama: null,
          status_baru: 'baru',
          id_pengubah: data.id_pemohon,
        });
        return row;
      }),
      updateStatus: jest.fn(async (id, { from, to, id_pengubah, catatan }) => {
        const rev = revisions.find((r) => r.id_revisi === Number(id));
        if (!rev || rev.status !== from) return null;
        rev.status = to;
        revisionHistory.push({
          id_riwayat: histSeq++,
          id_revisi: rev.id_revisi,
          status_lama: from,
          status_baru: to,
          id_pengubah,
          catatan: catatan || null,
        });
        return rev;
      }),
    };

    const billingRepository = {
      findById: jest.fn(async (id) => invoices.find((i) => i.id_tagihan === Number(id)) || null),
      findPayments: jest.fn(async (id) => payments.filter((p) => p.id_tagihan === Number(id))),
      findPaymentById: jest.fn(async (id) => {
        const p = payments.find((item) => item.id_pembayaran === Number(id));
        if (!p) return null;
        const inv = invoices.find((i) => i.id_tagihan === p.id_tagihan);
        return {
          ...p,
          id_proyek: inv.id_proyek,
          id_klien: inv.id_klien,
          nomor_faktur: inv.nomor_faktur,
          nominal: inv.nominal,
        };
      }),
      hasPendingPayment: jest.fn(async (id) =>
        payments.some((p) => p.id_tagihan === Number(id) && p.status_verifikasi === 'menunggu')
      ),
      createPayment: jest.fn(async (data) => {
        const row = { id_pembayaran: paySeq++, ...data };
        payments.push(row);
        return row;
      }),
      updateInvoiceStatus: jest.fn(async (id, status) => {
        const inv = invoices.find((i) => i.id_tagihan === Number(id));
        if (inv) inv.status = status;
      }),
      verifyPayment: jest.fn(async (idPembayaran, { status_verifikasi, catatan_verifikasi, id_verifikator }) => {
        const pay = payments.find((p) => p.id_pembayaran === Number(idPembayaran));
        if (!pay) return null;
        pay.status_verifikasi = status_verifikasi;
        pay.catatan_verifikasi = catatan_verifikasi || null;
        pay.id_verifikator = id_verifikator;
        const inv = invoices.find((i) => i.id_tagihan === pay.id_tagihan);
        inv.status = status_verifikasi === 'disetujui' ? 'lunas' : 'belum_lunas';
        return {
          id_pembayaran: pay.id_pembayaran,
          id_tagihan: inv.id_tagihan,
          status_verifikasi,
          status_tagihan: inv.status,
        };
      }),
    };

    const notificationRepository = {
      findClientUserId: jest.fn(async (idKlien) => (Number(idKlien) === 10 ? 3 : 4)),
      findByUser: jest.fn(async (idPengguna) =>
        notifications.filter((n) => n.id_pengguna === Number(idPengguna))
      ),
      create: jest.fn(async (data) => {
        const row = { id_notifikasi: notifSeq++, dibaca: false, ...data };
        notifications.push(row);
        return row;
      }),
      notifyAdmins: jest.fn(async ({ id_proyek, tipe, pesan }) => {
        const row = { id_notifikasi: notifSeq++, id_pengguna: 1, id_proyek, tipe, pesan, dibaca: false };
        notifications.push(row);
        return [row];
      }),
      markAsRead: jest.fn(async (idNotif, idUser) => {
        const row = notifications.find((n) => n.id_notifikasi === Number(idNotif) && n.id_pengguna === Number(idUser));
        if (!row) return null;
        row.dibaca = true;
        return row;
      }),
    };

    const fileStorage = {
      remove: jest.fn(async () => {}),
      exists: jest.fn(async () => true),
      path: jest.fn((name) => name),
    };

    return {
      app: createApp({
        projectRepository,
        revisionRepository,
        billingRepository,
        notificationRepository,
        fileStorage,
      }),
      invoices,
      projects,
    };
  }

  test('Revisi: klien ajukan revisi, lompat Baru -> Selesai ditolak (409), tim ubah satu tahap', async () => {
    const { app } = createStatefulDeps();

    const submitRes = await request(app)
      .post('/api/projects/1/revisions')
      .set('Authorization', `Bearer ${rinaToken}`)
      .send({
        judul: 'Perbesar Logo',
        deskripsi: 'Mohon perbesar logo pada header sebesar 15%',
        layar_terkait: 'Header',
      });

    expect(submitRes.status).toBe(201);
    expect(submitRes.body.data.status).toBe('baru');
    const revId = submitRes.body.data.id_revisi;

    // Lompat Baru -> Selesai harus ditolak
    const jumpRes = await request(app)
      .patch(`/api/revisions/${revId}/status`)
      .set('Authorization', `Bearer ${timToken}`)
      .send({ status: 'selesai' });

    expect(jumpRes.status).toBe(409);
    expect(jumpRes.body.code).toBe('INVALID_STATUS_TRANSITION');

    // Satu tahap: Baru -> Dikerjakan
    const step1 = await request(app)
      .patch(`/api/revisions/${revId}/status`)
      .set('Authorization', `Bearer ${timToken}`)
      .send({ status: 'dikerjakan' });

    expect(step1.status).toBe(200);
    expect(step1.body.data.status).toBe('dikerjakan');

    // Satu tahap: Dikerjakan -> Selesai
    const step2 = await request(app)
      .patch(`/api/revisions/${revId}/status`)
      .set('Authorization', `Bearer ${timToken}`)
      .send({ status: 'selesai' });

    expect(step2.status).toBe(200);
    expect(step2.body.data.status).toBe('selesai');
  });

  test('Persetujuan (UC-12): klien menyetujui proyek berstatus menunggu_persetujuan', async () => {
    const { app } = createStatefulDeps();

    // Klien lain ditolak (403)
    const otherClientRes = await request(app)
      .patch('/api/projects/2/approve')
      .set('Authorization', `Bearer ${budiToken}`)
      .send({});
    expect(otherClientRes.status).toBe(403);

    // Studio tidak boleh menyetujui atas nama klien (403)
    const studioRes = await request(app)
      .patch('/api/projects/2/approve')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({});
    expect(studioRes.status).toBe(403);

    // Proyek status 'berjalan' ditolak (409)
    const notReadyRes = await request(app)
      .patch('/api/projects/1/approve')
      .set('Authorization', `Bearer ${rinaToken}`)
      .send({});
    expect(notReadyRes.status).toBe(409);
    expect(notReadyRes.body.code).toBe('INVALID_PROJECT_STATUS');

    // Proyek status 'menunggu_persetujuan' berhasil disetujui -> 'disetujui'
    const approveRes = await request(app)
      .patch('/api/projects/2/approve')
      .set('Authorization', `Bearer ${rinaToken}`)
      .send({ catatan: 'Hasil akhir sudah sesuai brief.' });

    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.status).toBe('disetujui');
  });

  test('Pembayaran & Notifikasi: unggah bukti bayar, verifikasi admin -> lunas, dan cek pengingat di notifikasi Rina', async () => {
    const { app } = createStatefulDeps();

    // 1. Admin kirim pengingat untuk tagihan Rina
    const reminderRes = await request(app)
      .post('/api/invoices/1/reminders')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(reminderRes.status).toBe(201);

    // 2. Rina membuka menu Notifikasi dan melihat pengingat dari Admin
    const rinaNotifs = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${rinaToken}`);
    expect(rinaNotifs.status).toBe(200);
    expect(rinaNotifs.body.data).toHaveLength(1);
    expect(rinaNotifs.body.data[0].tipe).toBe('pengingat_tagihan');
    expect(rinaNotifs.body.data[0].pesan).toContain('INV-2026-089');

    // 3. Rina mengunggah bukti pembayaran (PDF valid)
    const pdfBuffer = Buffer.from('%PDF-1.7 bukti transfer');
    const uploadRes = await request(app)
      .post('/api/invoices/1/payments')
      .set('Authorization', `Bearer ${rinaToken}`)
      .field('tanggal_bayar', '2026-12-10')
      .field('nominal_bayar', '25000000')
      .attach('berkas', pdfBuffer, 'bukti-transfer.pdf');

    expect(uploadRes.status).toBe(201);
    const paymentId = uploadRes.body.data.id_pembayaran;

    // 4. Admin memverifikasi bukti pembayaran sampai tagihan Lunas
    const verifyRes = await request(app)
      .patch(`/api/payments/${paymentId}/verification`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status_verifikasi: 'disetujui' });

    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.status_verifikasi).toBe('disetujui');
    expect(verifyRes.body.data.status_tagihan).toBe('lunas');
  });
});
