
function createBillingController(billingService) {
  return {
    async list(req, res) {
      const data = await billingService.list(req.query, req.user);
      res.status(200).json({
        success: true,
        data,
      });
    },

    async detail(req, res) {
      const data = await billingService.detail(Number(req.params.id));
      res.status(200).json({
        success: true,
        data,
      });
    },

    async create(req, res) {
      const data = await billingService.create(req.body, req.user);
      res.status(201).json({
        success: true,
        message: 'Tagihan berhasil dibuat.',
        data,
      });
    },

    async update(req, res) {
      const data = await billingService.update(
        Number(req.params.id),
        req.body
      );

      res.status(200).json({
        success: true,
        message: 'Tagihan berhasil diperbarui.',
        data,
      });
    },

    async uploadProof(req, res) {
      const data = await billingService.uploadProof(
        Number(req.params.id),
        req.file,
        req.body,
        req.user
      );

      res.status(201).json({
        success: true,
        message: 'Bukti pembayaran berhasil dikirim.',
        data,
      });
    },

    async verifyPayment(req, res) {
      const data = await billingService.verifyPayment(
        Number(req.params.paymentId),
        req.body,
        req.user
      );

      res.status(200).json({
        success: true,
        message: 'Verifikasi pembayaran berhasil.',
        data,
      });
    },

    async sendReminder(req, res) {
      const data = await billingService.sendReminder(
        Number(req.params.id),
        req.user
      );

      res.status(200).json({
        success: true,
        message: data.message,
        data: data.notification,
      });
    },
  };
}

module.exports = { createBillingController };
