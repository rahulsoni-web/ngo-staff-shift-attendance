const { z } = require('zod');

const SHIFT_STATUSES = ['SCHEDULED', 'CANCELLED'];

const createShiftSchema = z
  .object({
    userId: z.coerce.number().int().positive(),
    driveId: z.coerce.number().int().positive(),
    title: z.string().trim().min(2).max(150),
    startTime: z.coerce.date(),
    endTime: z.coerce.date(),
    notes: z.string().trim().max(2000).optional().nullable(),
  })
  .refine((data) => data.endTime > data.startTime, {
    message: 'endTime must be after startTime',
    path: ['endTime'],
  });

const updateShiftSchema = z
  .object({
    userId: z.coerce.number().int().positive().optional(),
    driveId: z.coerce.number().int().positive().optional(),
    title: z.string().trim().min(2).max(150).optional(),
    startTime: z.coerce.date().optional(),
    endTime: z.coerce.date().optional(),
    status: z.enum(SHIFT_STATUSES).optional(),
    notes: z.string().trim().max(2000).optional().nullable(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

const listShiftsQuerySchema = z.object({
  userId: z.coerce.number().int().positive().optional(),
  driveId: z.coerce.number().int().positive().optional(),
  status: z.enum(['SCHEDULED', 'COMPLETED', 'CANCELLED']).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
}).refine((data) => !data.from || !data.to || data.to >= data.from, {
  message: 'to must be on or after from',
  path: ['to'],
});

module.exports = {
  createShiftSchema,
  updateShiftSchema,
  listShiftsQuerySchema,
};
