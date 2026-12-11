const { z } = require('zod');

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const createDriveSchema = z
  .object({
    title: z.string().trim().min(3).max(150),
    slug: z.string().trim().toLowerCase().regex(slugRegex, 'Slug must be lowercase kebab-case').optional(),
    location: z.string().trim().min(2).max(150),
    district: z.string().trim().min(2).max(100),
    description: z.string().trim().min(10).max(2000),
    startDate: z.coerce.date(),
    endDate: z.coerce.date().optional().nullable(),
    isPublic: z.boolean().optional().default(true),
  })
  .refine((data) => !data.endDate || data.endDate >= data.startDate, {
    message: 'endDate must be on or after startDate',
    path: ['endDate'],
  });

const updateDriveSchema = z
  .object({
    title: z.string().trim().min(3).max(150).optional(),
    slug: z.string().trim().toLowerCase().regex(slugRegex, 'Slug must be lowercase kebab-case').optional(),
    location: z.string().trim().min(2).max(150).optional(),
    district: z.string().trim().min(2).max(100).optional(),
    description: z.string().trim().min(10).max(2000).optional(),
    startDate: z.coerce.date().optional(),
    endDate: z.coerce.date().optional().nullable(),
    isPublic: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

const listDrivesQuerySchema = z.object({
  district: z.string().trim().min(1).optional(),
  isPublic: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  search: z.string().trim().min(1).optional(),
});

module.exports = {
  createDriveSchema,
  updateDriveSchema,
  listDrivesQuerySchema,
};
