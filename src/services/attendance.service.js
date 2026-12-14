const prisma = require('../config/prisma');
const { AppError } = require('../utils/errors');
const { assertCanAccessShift, isManager } = require('./shift.service');

function getUtcDayBounds(date) {
  const start = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { start, end };
}

function allocateOvertime(workedMinutes, regularMinutes) {
  let accrued = 0;
  return workedMinutes.map((minutes) => {
    const overtime = Math.max(0, accrued + minutes - regularMinutes) -
      Math.max(0, accrued - regularMinutes);
    accrued += minutes;
    return overtime;
  });
}

async function listAttendance(query, requester) {
  const where = {};
  if (isManager(requester)) {
    if (query.userId) where.shift = { userId: query.userId };
  } else {
    where.shift = { userId: requester.id };
  }
  if (query.from || query.to) {
    where.clockIn = {};
    if (query.from) where.clockIn.gte = query.from;
    if (query.to) where.clockIn.lte = query.to;
  }
  return prisma.attendance.findMany({
    where,
    include: {
      shift: {
        select: {
          id: true,
          userId: true,
          title: true,
          startTime: true,
          endTime: true,
          drive: { select: { id: true, title: true, district: true } },
          user: { select: { id: true, name: true, email: true } },
        },
      },
    },
    orderBy: { clockIn: 'desc' },
  });
}

async function getAttendance(shiftId, requester) {
  const shift = await prisma.shift.findUnique({
    where: { id: shiftId },
    include: { attendance: true },
  });
  if (!shift) throw new AppError('Shift not found', 404);
  assertCanAccessShift(requester, shift);
  if (!shift.attendance) throw new AppError('Attendance record not found', 404);
  return shift.attendance;
}

async function clockIn(shiftId, requester) {
  const shift = await prisma.shift.findUnique({ where: { id: shiftId } });
  if (!shift) throw new AppError('Shift not found', 404);
  assertCanAccessShift(requester, shift);
  if (shift.status === 'CANCELLED') {
    throw new AppError('Cannot clock in to a cancelled shift', 409);
  }
  const existing = await prisma.attendance.findUnique({ where: { shiftId } });
  if (existing) throw new AppError('Attendance has already been started for this shift', 409);

  return prisma.attendance.create({
    data: { shiftId, clockIn: new Date(), status: 'PRESENT' },
    include: { shift: { select: { id: true, title: true, userId: true } } },
  });
}

async function clockOut(shiftId, requester, { notes } = {}) {
  const now = new Date();
  return prisma.$transaction(async (tx) => {
    const shift = await tx.shift.findUnique({
      where: { id: shiftId },
      include: { attendance: true, user: { select: { dailyRegularMinutes: true } } },
    });
    if (!shift) throw new AppError('Shift not found', 404);
    assertCanAccessShift(requester, shift);
    if (!shift.attendance || !shift.attendance.clockIn) {
      throw new AppError('Clock in before clocking out', 409);
    }
    if (shift.attendance.clockOut) {
      throw new AppError('Attendance has already been clocked out', 409);
    }
    if (now < shift.attendance.clockIn) {
      throw new AppError('Clock-out time must be after clock-in time', 400);
    }

    const workedMinutes = Math.floor((now.getTime() - shift.attendance.clockIn.getTime()) / 60000);
    const scheduledMinutes = Math.floor((shift.endTime.getTime() - shift.startTime.getTime()) / 60000);
    const status = shift.attendance.clockIn > shift.startTime
      ? 'LATE'
      : workedMinutes < scheduledMinutes ? 'PARTIAL' : 'PRESENT';

    const attendance = await tx.attendance.update({
      where: { shiftId },
      data: {
        clockOut: now,
        workedMinutes,
        status,
        notes: notes ?? shift.attendance.notes,
      },
    });
    await tx.shift.update({
      where: { id: shiftId },
      data: { status: 'COMPLETED' },
    });

    const { start, end } = getUtcDayBounds(shift.attendance.clockIn);
    const dayAttendance = await tx.attendance.findMany({
      where: {
        shift: { userId: shift.userId },
        clockIn: { gte: start, lt: end },
        clockOut: { not: null },
      },
      orderBy: [{ clockIn: 'asc' }, { id: 'asc' }],
      select: { id: true, workedMinutes: true },
    });
    const allocations = allocateOvertime(
      dayAttendance.map((record) => record.workedMinutes),
      shift.user.dailyRegularMinutes
    );
    await Promise.all(dayAttendance.map((record, index) =>
      tx.attendance.update({
        where: { id: record.id },
        data: { overtimeMinutes: allocations[index] },
      })
    ));

    return {
      ...attendance,
      overtimeMinutes: allocations[dayAttendance.findIndex((record) => record.id === attendance.id)],
    };
  });
}

module.exports = {
  listAttendance,
  getAttendance,
  clockIn,
  clockOut,
  allocateOvertime,
  getUtcDayBounds,
};
