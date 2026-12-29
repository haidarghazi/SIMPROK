
function createReportController(reportService) {
  return {
    async getReport(_req, res) {
      const data = await reportService.getReport();

      res.status(200).json({
        success: true,
        data,
      });
    },
  };
}

module.exports = { createReportController };
