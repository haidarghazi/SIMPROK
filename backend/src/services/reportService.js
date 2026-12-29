
function createReportService({ reportRepository }) {
  return {
    async getReport() {
      const [summary, paymentHistory, invoiceStatuses] =
        await Promise.all([
          reportRepository.getSummary(),
          reportRepository.getPaymentHistory(),
          reportRepository.getInvoiceStatusSummary(),
        ]);

      return {
        summary,
        payment_history: paymentHistory,
        invoice_statuses: invoiceStatuses,
      };
    },
  };
}

module.exports = { createReportService };
