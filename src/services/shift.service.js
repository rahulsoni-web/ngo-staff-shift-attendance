const prisma = require('../config/prisma');
const { AppError } = require('../utils/errors');

const SHIFT_SELECT = {
  id: true,
  userId: true,
  driveId: true,
  title: true,
  startTime: true,
  endTime: true,
  status: true,
  notes: true,
  createdAt: true,
  updatedAt: true,
  user: {
    select: { id: true, name: true, email: true, role: true },
  },
  drive: {
    select: { id: true, title: true, slug: true, location: true, district: true },
  },
  attendance: true,
};

function isManager(user) {
  return user.role === 'ADMIN' || user.role === 'COORDINATOR';
}

function assertCanAccessShift(user, shift) {
  if (!isManager(user) && shift.userId !== user.id) {
    throw new AppError('Insufficient permissions', 403);
  }
}

async function validateAssignment(userId, driveId) {
  const [user, drive] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { id: true, isActive: true } }),
    prisma.drive.findUnique({ where: { id: driveId }, select: { id: true } }),
  ]);
  if (!user || !user.isActive) {
    throw new AppError('Active user not found', 404);
  }
  if (!drive) {
    throw new AppError('Drive not found', 404);
  }
}

async function assertNoOverlap(userId, startTime, endTime, excludeShiftId) {
  const conflict = await prisma.shift.findFirst({
    where: {
      userId,
      status: { not: 'CANCELLED' },
      ...(excludeShiftId ? { id: { not: excludeShiftId } } : {}),
      startTime: { lt: endTime },
      endTime: { gt: startTime },
    },
    select: { id: true },
  });
  if (conflict) {
    throw new AppError('Shift overlaps with an existing scheduled shift', 409, {
      conflictingShiftId: conflict.id,
    });
  }
}

async function listShifts(query, requester) {
  const where = {};
  if (isManager(requester)) {
    if (query.userId) where.userId = query.userId;
  } else {
    where.userId = requester.id;
  }
  if (query.driveId) where.driveId = query.driveId;
  if (query.status) where.status = query.status;
  if (query.from || query.to) {
    where.startTime = {};
    if (query.from) where.startTime.gte = query.from;
    if (query.to) where.startTime.lte = query.to;
  }
  return prisma.shift.findMany({
    where,
    select: SHIFT_SELECT,
    orderBy: { startTime: 'asc' },
  });
}

async function getShift(id, requester) {
  const shift = await prisma.shift.findUnique({
    where: { id },
    select: SHIFT_SELECT,
  });
  if (!shift) throw new AppError('Shift not found', 404);
  assertCanAccessShift(requester, shift);
  return shift;
}

async function createShift(data) {
  await validateAssignment(data.userId, data.driveId);
  await assertNoOverlap(data.userId, data.startTime, data.endTime);
  return prisma.shift.create({ data, select: SHIFT_SELECT });
}

async function updateShift(id, data) {
  const existing = await prisma.shift.findUnique({
    where: { id },
    include: { attendance: { select: { id: true } } },
  });
  if (!existing) throw new AppError('Shift not found', 404);
  if (existing.status === 'COMPLETED') {
    throw new AppError('Completed shifts cannot be changed', 409);
  }
  if (existing.attendance && (
    data.userId !== undefined ||
    data.driveId !== undefined ||
    data.startTime !== undefined ||
    data.endTime !== undefined ||
    data.status !== undefined
  )) {
    throw new AppError('A shift with an attendance record cannot be rescheduled or cancelled', 409);
  }
  if (data.status === 'SCHEDULED' && existing.status === 'CANCELLED') {
    throw new AppError('Cancelled shifts cannot be reactivated', 409);
  }

  const userId = data.userId ?? existing.userId;
  const driveId = data.driveId ?? existing.driveId;
  const startTime = data.startTime ?? existing.startTime;
  const endTime = data.endTime ?? existing.endTime;
  if (endTime <= startTime) {
    throw new AppError('endTime must be after startTime', 400);
  }
  if (data.userId !== undefined || data.driveId !== undefined) {
    await validateAssignment(userId, driveId);
  }
  if (
    existing.status !== 'CANCELLED' &&
    data.status !== 'CANCELLED' &&
    (userId !== existing.userId || startTime.getTime() !== existing.startTime.getTime() ||
      endTime.getTime() !== existing.endTime.getTime())
  ) {
    await assertNoOverlap(userId, startTime, endTime, id);
  }

  return prisma.shift.update({ where: { id }, data, select: SHIFT_SELECT });
}

async function deleteShift(id) {
  const shift = await prisma.shift.findUnique({
    where: { id },
    include: { attendance: { select: { id: true } } },
  });
  if (!shift) throw new AppError('Shift not found', 404);
  if (shift.attendance) {
    throw new AppError('Shifts with attendance records cannot be deleted; cancel the shift instead', 409);
  }
  await prisma.shift.delete({ where: { id } });
}

module.exports = {
  listShifts,
  getShift,
  createShift,
  updateShift,
  deleteShift,
  assertCanAccessShift,
  isManager,
  SHIFT_SELECT,
};
