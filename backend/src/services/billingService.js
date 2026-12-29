const { AppError } = require('../utils/errors');
const { validateFileContent, extensionOf } = require('../utils/fileValidation');

const ALLOWED_PROOF_EXTENSIONS = ['png', 'jpg', 'jpeg', 'pdf'];

function createBillingService({
  billingRepository,
  projectRepository,
  fileStorage,
  notificationRepository,
}) {
  async function get(id) {
    const invoice = await billingRepository.findById(id);

    if (!invoice) {
      throw new AppError(404, 'Tagihan tidak ditemukan.', 'NOT_FOUND');
    }

    return invoice;
  }

  async function assertProject(idProyek) {
    const project = await projectRepository.findById(idProyek);

    if (!project) {
      throw new AppError(404, 'Proyek tidak ditemukan.', 'PROJECT_NOT_FOUND');
    }

    return project;
  }

  function publicPayment(payment) {
    if (!payment) return payment;

    const { nama_simpan: _hidden, ...safePayment } = payment;
    return safePayment;
  }

  async function downloadProof(payment) {
    if (!(await fileStorage.exists(payment.nama_simpan))) {
      throw new AppError(
        404,
        'Bukti pembayaran tidak ditemukan di server.',
        'FILE_MISSING'
      );
    }

    return fileStorage.path(payment.nama_simpan);
  }

  return {
    get,

    async list(filters, user) {
      if (user.role === 'klien') {
        if (!user.id_klien) return [];

        return billingRepository.findAll({
          ...filters,
          id_klien: user.id_klien,
        });
      }

      return billingRepository.findAll(filters);
    },

    async detail(id) {
      const invoice = await get(id);
      const payments = await billingRepository.findPayments(id);

      return {
        ...invoice,
        pembayaran: payments.map(publicPayment),
      };
    },

    async create(data, user) {
      await assertProject(data.id_proyek);

      const created = await billingRepository.createInvoice({
        ...data,
        dibuat_oleh: user.id_pengguna,
        status: 'belum_lunas',
      });

      return get(created.id_tagihan);
    },

    async update(id, data) {
      const invoice = await get(id);

      if (invoice.status === 'lunas') {
        throw new AppError(
          409,
          'Tagihan yang sudah lunas tidak dapat diubah.',
          'INVOICE_PAID'
        );
      }

      if (data.id_proyek !== undefined && data.id_proyek !== invoice.id_proyek) {
        throw new AppError(
          409,
          'Proyek pada tagihan tidak dapat diganti.',
          'PROJECT_LOCKED'
        );
      }

      await billingRepository.updateInvoice(id, data);
      return get(id);
    },

    async uploadProof(id, file, fields, user) {
      if (!file) {
        throw new AppError(400, 'Bukti pembayaran wajib diunggah.', 'FILE_REQUIRED');
      }

      try {
        const extension = extensionOf(file.originalname);

        if (!ALLOWED_PROOF_EXTENSIONS.includes(extension)) {
          throw new AppError(
            400,
            'Bukti pembayaran hanya boleh berupa PNG, JPG, JPEG, atau PDF.',
            'INVALID_PROOF_FORMAT'
          );
        }

        await validateFileContent(file);

        const invoice = await get(id);

        if (invoice.status === 'lunas') {
          throw new AppError(
            409,
            'Tagihan ini sudah lunas.',
            'INVOICE_PAID'
          );
        }

        if (invoice.status === 'verifikasi_bukti') {
          throw new AppError(
            409,
            'Bukti pembayaran sebelumnya masih menunggu verifikasi.',
            'PROOF_PENDING'
          );
        }

        if (await billingRepository.hasPendingPayment(id)) {
          throw new AppError(
            409,
            'Masih ada bukti pembayaran yang menunggu verifikasi.',
            'PROOF_PENDING'
          );
        }

        const nominalBayar = Number(fields.nominal_bayar);

        if (!Number.isFinite(nominalBayar) || nominalBayar <= 0) {
          throw new AppError(
            400,
            'Nominal pembayaran harus lebih dari nol.',
            'INVALID_AMOUNT'
          );
        }

        if (nominalBayar !== Number(invoice.nominal)) {
          throw new AppError(
            400,
            'Nominal pembayaran harus sama dengan nominal tagihan.',
            'AMOUNT_MISMATCH'
          );
        }

        const payment = await billingRepository.createPayment({
          id_tagihan: id,
          nama_berkas: file.originalname,
          nama_simpan: file.filename,
          tipe_berkas: file.mimetype,
          ukuran_berkas: file.size,
          tanggal_bayar: fields.tanggal_bayar,
          nominal_bayar: nominalBayar,
          status_verifikasi: 'menunggu',
          id_pengunggah: user.id_pengguna,
        });

        await billingRepository.updateInvoiceStatus(id, 'verifikasi_bukti');

        if (
          notificationRepository &&
          typeof notificationRepository.notifyAdmins === 'function'
        ) {
          await notificationRepository.notifyAdmins({
            id_proyek: invoice.id_proyek,
            tipe: 'pembayaran_masuk',
            pesan: `Bukti pembayaran untuk faktur ${invoice.nomor_faktur} sebesar Rp${nominalBayar.toLocaleString('id-ID')} telah diunggah dan menunggu verifikasi.`,
          });
        }

        return publicPayment(payment);
      } catch (err) {
        await fileStorage.remove(file.filename);
        throw err;
      }
    },

    async verifyPayment(idPembayaran, data, user) {
      const payment = await billingRepository.findPaymentById(idPembayaran);

      if (!payment) {
        throw new AppError(
          404,
          'Bukti pembayaran tidak ditemukan.',
          'PAYMENT_NOT_FOUND'
        );
      }

      if (payment.status_verifikasi !== 'menunggu') {
        throw new AppError(
          409,
          'Bukti pembayaran sudah diverifikasi.',
          'PAYMENT_ALREADY_VERIFIED'
        );
      }

      if (!['disetujui', 'ditolak'].includes(data.status_verifikasi)) {
        throw new AppError(
          400,
          'Status verifikasi tidak valid.',
          'INVALID_VERIFICATION_STATUS'
        );
      }

      const result = await billingRepository.verifyPayment(idPembayaran, {
        ...data,
        id_verifikator: user.id_pengguna,
      });

      if (!result) {
        throw new AppError(
          404,
          'Bukti pembayaran tidak ditemukan.',
          'PAYMENT_NOT_FOUND'
        );
      }

      if (
        notificationRepository &&
        typeof notificationRepository.findClientUserId === 'function' &&
        typeof notificationRepository.create === 'function' &&
        payment.id_klien
      ) {
        const clientUserId = await notificationRepository.findClientUserId(payment.id_klien);
        if (clientUserId) {
          const isApproved = data.status_verifikasi === 'disetujui';
          const reason = data.catatan_verifikasi ? ` Alasan: ${data.catatan_verifikasi}` : '';
          await notificationRepository.create({
            id_pengguna: clientUserId,
            id_proyek: payment.id_proyek ?? null,
            tipe: 'verifikasi_pembayaran',
            pesan: isApproved
              ? `Pembayaran faktur ${payment.nomor_faktur} sebesar Rp${Number(payment.nominal).toLocaleString('id-ID')} telah diverifikasi (Lunas).`
              : `Bukti pembayaran faktur ${payment.nomor_faktur} ditolak.${reason}`,
          });
        }
      }

      return result;
    },

    async getPaymentProof(idPembayaran) {
      const payment = await billingRepository.findPaymentById(idPembayaran);

      if (!payment) {
        throw new AppError(
          404,
          'Bukti pembayaran tidak ditemukan.',
          'PAYMENT_NOT_FOUND'
        );
      }

      const filePath = await downloadProof(payment);

      return {
        filePath,
        fileName: payment.nama_berkas,
        mimeType: payment.tipe_berkas,
      };
    },

    async sendReminder(id, user) {
      const invoice = await get(id);

      if (invoice.status === 'lunas') {
        throw new AppError(
          409,
          'Tagihan sudah lunas. Pengingat tidak diperlukan.',
          'INVOICE_PAID'
        );
      }

      if (
        !notificationRepository ||
        typeof notificationRepository.create !== 'function'
      ) {
        throw new AppError(
          500,
          'Fitur notifikasi belum dikonfigurasi.',
          'NOTIFICATION_UNAVAILABLE'
        );
      }

      const clientUserId = invoice.id_klien
        ? await notificationRepository.findClientUserId(invoice.id_klien)
        : null;

      if (!clientUserId) {
        throw new AppError(
          409,
          'Akun pengguna klien pada tagihan ini belum terhubung.',
          'CLIENT_USER_NOT_FOUND'
        );
      }

      const result = await notificationRepository.create({
        id_pengguna: clientUserId,
        id_proyek: invoice.id_proyek,
        tipe: 'pengingat_tagihan',
        pesan: `Pengingat pembayaran untuk faktur ${invoice.nomor_faktur}, sebesar Rp${Number(invoice.nominal).toLocaleString('id-ID')}.`,
      });

      return {
        message: 'Pengingat tagihan berhasil dibuat.',
        notification: result,
      };
    },
  };
}

module.exports = { createBillingService };