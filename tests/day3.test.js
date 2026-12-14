const test = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'day3-local-test-secret';
process.env.DATABASE_URL = 'file:./dev.db';

const prisma = require('../src/config/prisma');
const app = require('../src/app');
const { allocateOvertime } = require('../src/services/attendance.service');

let server;
let baseUrl;
let admin;
let staff;
let drive;
let adminToken;
let staffToken;

async function request(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, options);
  const text = await response.text();
  let body = null;
  if (text && !response.headers.get('content-type')?.includes('text/csv')) {
    body = JSON.parse(text);
  }
  return { status: response.status, body, text, headers: response.headers };
}

function authHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
}

test.before(async () => {
  const passwordHash = await bcrypt.hash('Password123!', 4);
  const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  admin = await prisma.user.create({
    data: {
      name: 'Day Three Admin',
      email: `day3-admin-${suffix}@example.com`,
      passwordHash,
      role: 'ADMIN',
    },
  });
  staff = await prisma.user.create({
    data: {
      name: 'Day Three Staff',
      email: `day3-staff-${suffix}@example.com`,
      passwordHash,
      dailyRegularMinutes: 480,
    },
  });
  drive = await prisma.drive.create({
    data: {
      title: 'Day Three Drive',
      slug: `day-three-drive-${suffix}`,
      location: 'Test Village',
      district: 'Test District',
      description: 'A drive created for Day Three API tests.',
      startDate: new Date(Date.now() - 24 * 60 * 60 * 1000),
    },
  });
  adminToken = jwt.sign({ sub: admin.id, role: admin.role }, process.env.JWT_SECRET);
  staffToken = jwt.sign({ sub: staff.id, role: staff.role }, process.env.JWT_SECRET);

  await new Promise((resolve, reject) => {
    server = app.listen(0, '127.0.0.1', resolve);
    server.on('error', reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  if (admin) await prisma.user.delete({ where: { id: admin.id } });
  if (staff) await prisma.user.delete({ where: { id: staff.id } });
  if (drive) await prisma.drive.delete({ where: { id: drive.id } });
  await prisma.$disconnect();
  if (server) await new Promise((resolve) => server.close(resolve));
});

test('overtime is allocated incrementally over the daily regular-minutes limit', () => {
  assert.deepEqual(allocateOvertime([300, 300, 90], 480), [0, 120, 90]);
  assert.deepEqual(allocateOvertime([240, 240], 480), [0, 0]);
});

test('staff shifts enforce overlap rules and support attendance and monthly exports', async () => {
  const startTime = new Date(Date.now() - 60_000);
  const endTime = new Date(Date.now() + 3_600_000);
  const shiftPayload = {
    userId: staff.id,
    driveId: drive.id,
    title: 'Day Three Test Shift',
    startTime: startTime.toISOString(),
    endTime: endTime.toISOString(),
  };

  const created = await request('/api/shifts', {
    method: 'POST',
    headers: authHeaders(adminToken),
    body: JSON.stringify(shiftPayload),
  });
  assert.equal(created.status, 201);
  const shiftId = created.body.shift.id;

  const overlap = await request('/api/shifts', {
    method: 'POST',
    headers: authHeaders(adminToken),
    body: JSON.stringify({
      ...shiftPayload,
      title: 'Overlapping Shift',
      startTime: new Date(startTime.getTime() + 30_000).toISOString(),
      endTime: new Date(endTime.getTime() + 30_000).toISOString(),
    }),
  });
  assert.equal(overlap.status, 409);

  const staffShifts = await request('/api/shifts', {
    headers: authHeaders(staffToken),
  });
  assert.equal(staffShifts.status, 200);
  assert.ok(staffShifts.body.shifts.some((shift) => shift.id === shiftId));

  const forbiddenSchedule = await request('/api/shifts', {
    method: 'POST',
    headers: authHeaders(staffToken),
    body: JSON.stringify(shiftPayload),
  });
  assert.equal(forbiddenSchedule.status, 403);

  const clockIn = await request(`/api/attendance/${shiftId}/clock-in`, {
    method: 'POST',
    headers: authHeaders(staffToken),
  });
  assert.equal(clockIn.status, 201);

  const duplicateClockIn = await request(`/api/attendance/${shiftId}/clock-in`, {
    method: 'POST',
    headers: authHeaders(staffToken),
  });
  assert.equal(duplicateClockIn.status, 409);

  const cancelWithAttendance = await request(`/api/shifts/${shiftId}`, {
    method: 'PATCH',
    headers: authHeaders(adminToken),
    body: JSON.stringify({ status: 'CANCELLED' }),
  });
  assert.equal(cancelWithAttendance.status, 409);

  const clockOut = await request(`/api/attendance/${shiftId}/clock-out`, {
    method: 'POST',
    headers: authHeaders(staffToken),
    body: JSON.stringify({ notes: 'Completed Day Three attendance test.' }),
  });
  assert.equal(clockOut.status, 200);
  assert.ok(clockOut.body.attendance.clockOut);
  assert.equal(clockOut.body.attendance.status, 'LATE');
  assert.equal(clockOut.body.attendance.overtimeMinutes, 0);

  const repeatedClockOut = await request(`/api/attendance/${shiftId}/clock-out`, {
    method: 'POST',
    headers: authHeaders(staffToken),
    body: JSON.stringify({}),
  });
  assert.equal(repeatedClockOut.status, 409);

  const month = new Date().toISOString().slice(0, 7);
  const jsonReport = await request(`/api/reports/monthly?month=${month}`, {
    headers: authHeaders(adminToken),
  });
  assert.equal(jsonReport.status, 200);
  assert.ok(jsonReport.body.attendance.some((record) => record.shift.id === shiftId));

  const csvReport = await request(`/api/reports/monthly?month=${month}&format=csv`, {
    headers: authHeaders(staffToken),
  });
  assert.equal(csvReport.status, 200);
  assert.match(csvReport.headers.get('content-type'), /text\/csv/);
  assert.match(csvReport.text, /Day Three Test Shift/);
});
