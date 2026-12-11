const bcrypt = require('bcryptjs');
const prisma = require('../config/prisma');
const { AppError } = require('../utils/errors');
const { USER_PUBLIC_SELECT, SALT_ROUNDS } = require('./auth.service');

async function listUsers({ role, isActive, search } = {}) {
  const where = {};
  if (role) where.role = role;
  if (typeof isActive === 'boolean') where.isActive = isActive;
  if (search) {
    where.OR = [
      { name: { contains: search } },
      { email: { contains: search } },
    ];
  }

  return prisma.user.findMany({
    where,
    select: USER_PUBLIC_SELECT,
    orderBy: { createdAt: 'desc' },
  });
}

async function getUserById(id) {
  const user = await prisma.user.findUnique({
    where: { id },
    select: USER_PUBLIC_SELECT,
  });
  if (!user) {
    throw new AppError('User not found', 404);
  }
  return user;
}

async function createUser(data) {
  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing) {
    throw new AppError('Email is already registered', 409);
  }

  const passwordHash = await bcrypt.hash(data.password, SALT_ROUNDS);
  return prisma.user.create({
    data: {
      name: data.name,
      email: data.email,
      passwordHash,
      role: data.role ?? 'STAFF',
      phone: data.phone ?? null,
      designation: data.designation ?? 'Field Educator',
      dailyRegularMinutes: data.dailyRegularMinutes ?? 480,
      isActive: data.isActive ?? true,
    },
    select: USER_PUBLIC_SELECT,
  });
}

async function updateUser(id, data) {
  await getUserById(id);

  const updateData = { ...data };
  if (updateData.password) {
    updateData.passwordHash = await bcrypt.hash(updateData.password, SALT_ROUNDS);
    delete updateData.password;
  }

  return prisma.user.update({
    where: { id },
    data: updateData,
    select: USER_PUBLIC_SELECT,
  });
}

async function deleteUser(id) {
  await getUserById(id);
  await prisma.user.delete({ where: { id } });
}

module.exports = {
  listUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
};
