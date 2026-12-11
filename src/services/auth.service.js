const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../config/prisma');
const { AppError } = require('../utils/errors');
const { getJwtSecret } = require('../middleware/auth');

const SALT_ROUNDS = 10;

const USER_PUBLIC_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  phone: true,
  designation: true,
  dailyRegularMinutes: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
};

function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, getJwtSecret(), {
    expiresIn: '7d',
  });
}

async function register(data) {
  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing) {
    throw new AppError('Email is already registered', 409);
  }

  const passwordHash = await bcrypt.hash(data.password, SALT_ROUNDS);
  const user = await prisma.user.create({
    data: {
      name: data.name,
      email: data.email,
      passwordHash,
      role: 'STAFF',
      phone: data.phone ?? null,
      designation: data.designation ?? 'Field Educator',
    },
    select: USER_PUBLIC_SELECT,
  });

  const token = signToken(user);
  return { user, token };
}

async function login({ email, password }) {
  const userRecord = await prisma.user.findUnique({ where: { email } });
  if (!userRecord) {
    throw new AppError('Invalid email or password', 401);
  }

  if (!userRecord.isActive) {
    throw new AppError('User account is inactive', 403);
  }

  const valid = await bcrypt.compare(password, userRecord.passwordHash);
  if (!valid) {
    throw new AppError('Invalid email or password', 401);
  }

  const { passwordHash, ...user } = userRecord;
  const token = signToken(user);
  return { user, token };
}

module.exports = { register, login, USER_PUBLIC_SELECT, SALT_ROUNDS };
