const { z } = require('zod');

const ROLES = ['ADMIN', 'COORDINATOR', 'STAFF'];

const createUserSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(128),
  role: z.enum(ROLES).optional().default('STAFF'),
  phone: z.string().trim().min(7).max(20).optional().nullable(),
  designation: z.string().trim().min(2).max(100).optional(),
  dailyRegularMinutes: z.coerce.number().int().min(60).max(1440).optional(),
  isActive: z.boolean().optional(),
});

const updateUserSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    email: z.string().trim().email().toLowerCase().optional(),
    password: z.string().min(8).max(128).optional(),
    role: z.enum(ROLES).optional(),
    phone: z.string().trim().min(7).max(20).optional().nullable(),
    designation: z.string().trim().min(2).max(100).optional(),
    dailyRegularMinutes: z.coerce.number().int().min(60).max(1440).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

const listUsersQuerySchema = z.object({
  role: z.enum(ROLES).optional(),
  isActive: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  search: z.string().trim().min(1).optional(),
});

module.exports = {
  ROLES,
  createUserSchema,
  updateUserSchema,
  listUsersQuerySchema,
};
