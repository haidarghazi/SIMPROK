
const express = require('express');
const { AppError } = require('../utils/errors');
const { validate } = require('../middleware/validate');
const {
  requireAuth,
  requireRole,
  requireClientOwnership,
} = require('../middleware/auth');
const { uploadSingle } = require('../middleware/upload');
const fileStorage = require('../services/fileStorage');
const v = require('../validators/billingValidator');

const handle = (fn) => async (req, res, next) => {
  try {
    await fn(req, res);
  } catch (err) {
    next(err);
  }
};

const send = (res, data, message, status = 200) =>
  res.status(status).json({
    success: true,
    ...(message && { message }),
    data,
  });

function createBillingRoutes({ billing }) {
  const router = express.Router();
  // Sesuai SRS dan class diagram, kelolaTagihan() dan verifikasiPembayaran() milik Admin/Owner.
  const adminOnly = requireRole('admin');
  const id = validate(
    require('../validators/projectModuleValidator').idParam,
    'params'
  );

  const loadInvoice = async (req, _res, next) => {
    try {
      req.invoice = await billing.get(Number(req.params.id));
      req.project = { id_klien: req.invoice.id_klien };
      next();
    } catch (err) {
      next(err);
    }
  };

  const owner = requireClientOwnership((req) => req.project.id_klien);

  const invoiceAccess = [
    requireAuth,
    requireRole('admin', 'klien'),
    id,
    loadInvoice,
    owner,
  ];

  // UC-14: Daftar dan detail tagihan.
  router.get('/invoices', requireAuth, requireRole('admin', 'klien'), handle(async (req, res) => {
    const parsed = v.invoiceQuery.safeParse(req.query);

    if (!parsed.success) {
      throw new AppError(
        400,
        parsed.error.issues[0].message,
        'VALIDATION_ERROR'
      );
    }

    send(res, await billing.list(parsed.data, req.user));
  }));

  router.get('/invoices/:id', invoiceAccess, handle(async (req, res) => {
    send(res, await billing.detail(req.params.id));
  }));

  // UC-14: Pembuatan dan perubahan tagihan hanya untuk admin.
  router.post(
    '/invoices',
    requireAuth,
    adminOnly,
    validate(v.createInvoice),
    handle(async (req, res) => {
      send(
        res,
        await billing.create(req.body, req.user),
        'Tagihan berhasil dibuat.',
        201
      );
    })
  );

  router.put(
    '/invoices/:id',
    requireAuth,
    adminOnly,
    id,
    validate(v.updateInvoice),
    handle(async (req, res) => {
      send(
        res,
        await billing.update(req.params.id, req.body),
        'Tagihan berhasil diperbarui.'
      );
    })
  );

  // UC-16: Klien melihat tagihan dan mengunggah bukti pembayaran.
  router.post(
    '/invoices/:id/payments',
    invoiceAccess,
    requireRole('klien'),
    uploadSingle,
    handle(async (req, res) => {
      const fields = v.uploadProofFields.safeParse(req.body || {});

      if (!fields.success) {
        if (req.file) {
          await fileStorage.remove(req.file.filename);
        }

        throw new AppError(
          400,
          fields.error.issues[0].message,
          'VALIDATION_ERROR'
        );
      }

      send(
        res,
        await billing.uploadProof(
          req.params.id,
          req.file,
          fields.data,
          req.user
        ),
        'Bukti pembayaran berhasil dikirim.',
        201
      );
    })
  );

  // UC-15: Admin melihat atau mengunduh bukti pembayaran.
  router.get(
    '/payments/:paymentId/proof',
    requireAuth,
    adminOnly,
    handle(async (req, res) => {
      const paymentId = Number(req.params.paymentId);

      if (!Number.isInteger(paymentId) || paymentId <= 0) {
        throw new AppError(
          400,
          'ID pembayaran tidak valid.',
          'VALIDATION_ERROR'
        );
      }

      const proof = await billing.getPaymentProof(paymentId);

      res.type(proof.mimeType);
      res.setHeader(
        'Content-Disposition',
        `inline; filename*=UTF-8''${encodeURIComponent(proof.fileName)}`
      );

      res.sendFile(proof.filePath);
    })
  );

  // UC-15: Admin memverifikasi bukti pembayaran.
  router.patch(
    '/payments/:paymentId/verification',
    requireAuth,
    adminOnly,
    validate(v.verifyPayment),
    handle(async (req, res) => {
      const paymentId = Number(req.params.paymentId);

      if (!Number.isInteger(paymentId) || paymentId <= 0) {
        throw new AppError(
          400,
          'ID pembayaran tidak valid.',
          'VALIDATION_ERROR'
        );
      }

      send(
        res,
        await billing.verifyPayment(paymentId, req.body, req.user),
        'Verifikasi pembayaran berhasil.'
      );
    })
  );

  // UC-18: Pengingat pembayaran (pemicu manual oleh admin).
  router.post(
    '/invoices/:id/reminders',
    requireAuth,
    adminOnly,
    id,
    handle(async (req, res) => {
      const result = await billing.sendReminder(
        req.params.id,
        req.user
      );

      send(res, result.notification, result.message, 201);
    })
  );

  return router;
}

module.exports = { createBillingRoutes };
