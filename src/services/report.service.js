const prisma = require('../config/prisma');
const { isManager } = require('./shift.service');

function getMonthBounds(month) {
  const [year, monthNumber] = month.split('-').map(Number);
  return {
    start: new Date(Date.UTC(year, monthNumber - 1, 1)),
    end: new Date(Date.UTC(year, monthNumber, 1)),
  };
}

async function getMonthlyReport(month, requester) {
  const { start, end } = getMonthBounds(month);
  const where = {
    clockIn: { gte: start, lt: end },
    shift: isManager(requester) ? {} : { userId: requester.id },
  };
  return prisma.attendance.findMany({
    where,
    include: {
      shift: {
        select: {
          id: true,
          title: true,
          startTime: true,
          endTime: true,
          user: { select: { id: true, name: true, email: true } },
          drive: { select: { id: true, title: true, district: true } },
        },
      },
    },
    orderBy: [{ clockIn: 'asc' }, { id: 'asc' }],
  });
}

function csvCell(value) {
  let text = value == null ? '' : String(value);
  if (/^[\s]*[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

function toCsv(records) {
  const columns = [
    ['userId', (row) => row.shift.user.id],
    ['userName', (row) => row.shift.user.name],
    ['userEmail', (row) => row.shift.user.email],
    ['drive', (row) => row.shift.drive.title],
    ['district', (row) => row.shift.drive.district],
    ['shift', (row) => row.shift.title],
    ['scheduledStart', (row) => row.shift.startTime.toISOString()],
    ['scheduledEnd', (row) => row.shift.endTime.toISOString()],
    ['clockIn', (row) => row.clockIn?.toISOString()],
    ['clockOut', (row) => row.clockOut?.toISOString()],
    ['status', (row) => row.status],
    ['workedMinutes', (row) => row.workedMinutes],
    ['overtimeMinutes', (row) => row.overtimeMinutes],
    ['notes', (row) => row.notes],
  ];
  return [
    columns.map(([name]) => csvCell(name)).join(','),
    ...records.map((record) => columns.map(([, value]) => csvCell(value(record))).join(',')),
  ].join('\r\n');
}

module.exports = { getMonthlyReport, getMonthBounds, toCsv };
