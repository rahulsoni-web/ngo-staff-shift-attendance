const { z } = require('zod');

const monthlyReportQuerySchema = z.object({
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'month must use YYYY-MM format'),
  format: z.enum(['json', 'csv']).default('json'),
});

module.exports = { monthlyReportQuerySchema };
