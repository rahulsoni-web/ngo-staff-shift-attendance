const { z } = require('zod');

const attendanceShiftParamSchema = z.object({
  shiftId: z.coerce.number().int().positive(),
});

const listAttendanceQuerySchema = z.object({
  userId: z.coerce.number().int().positive().optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
}).refine((data) => !data.from || !data.to || data.to >= data.from, {
  message: 'to must be on or after from',
  path: ['to'],
});

const clockOutSchema = z.object({
  notes: z.string().trim().max(2000).optional().nullable(),
}).optional().default({});

module.exports = {
  attendanceShiftParamSchema,
  listAttendanceQuerySchema,
  clockOutSchema,
};
