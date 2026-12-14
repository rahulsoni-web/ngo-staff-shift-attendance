const reportService = require('../services/report.service');

async function monthlyReport(req, res) {
  const { month, format } = req.query;
  const attendance = await reportService.getMonthlyReport(month, req.user);
  if (format === 'csv') {
    res
      .type('text/csv')
      .attachment(`monthly-attendance-${month}.csv`)
      .send(reportService.toCsv(attendance));
    return;
  }
  res.json({ month, count: attendance.length, attendance });
}

module.exports = { monthlyReport };
