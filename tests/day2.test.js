const test = require('node:test');
const assert = require('node:assert/strict');

process.env.JWT_SECRET = 'day2-local-test-secret';
process.env.DATABASE_URL = 'file:./dev.db';

const prisma = require('../src/config/prisma');
const app = require('../src/app');

let server;
let baseUrl;
let createdUserId;
let createdDriveId;

async function request(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, options);
  const text = await response.text();
  let body = null;
  if (text) body = JSON.parse(text);
  return { status: response.status, body };
}

test.before(async () => {
  await new Promise((resolve, reject) => {
    server = app.listen(0, '127.0.0.1', resolve);
    server.on('error', reject);
  });
  const address = server.address();
  baseUrl = `http://127.0.0.1:${address.port}`;
});

test.after(async () => {
  if (createdDriveId) {
    await prisma.drive.deleteMany({ where: { id: createdDriveId } });
  }
  if (createdUserId) {
    await prisma.user.deleteMany({ where: { id: createdUserId } });
  }
  await prisma.$disconnect();
  if (server) await new Promise((resolve) => server.close(resolve));
});

test('Day 2 authentication and validation endpoints work', async () => {
  const health = await request('/health');
  assert.equal(health.status, 200);
  assert.deepEqual(health.body, { status: 'ok' });

  const unauthorized = await request('/api/drives');
  assert.equal(unauthorized.status, 401);

  const malformed = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{email:',
  });
  assert.equal(malformed.status, 400);
  assert.deepEqual(await malformed.json(), { error: 'Invalid JSON payload' });

  const invalid = await request('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'bad', password: 'x' }),
  });
  assert.equal(invalid.status, 400);
  assert.equal(invalid.body.error, 'Validation failed');

  const unique = `day2-${Date.now()}-${Math.random().toString(16).slice(2)}@example.com`;
  const registration = await request('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Day Two Test',
      email: unique,
      password: 'Password123!',
      phone: '9876543210',
      designation: 'Field Educator',
    }),
  });
  assert.equal(registration.status, 201);
  assert.equal(registration.body.user.phone, '9876543210');
  createdUserId = registration.body.user.id;

  const login = await request('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: unique, password: 'Password123!' }),
  });
  assert.equal(login.status, 200);
  assert.ok(login.body.token);

  const me = await request('/api/auth/me', {
    headers: { Authorization: `Bearer ${login.body.token}` },
  });
  assert.equal(me.status, 200);
  assert.equal(me.body.user.email, unique);
});

test('Day 2 admin user and drive CRUD endpoints work', async () => {
  await prisma.user.update({
    where: { id: createdUserId },
    data: { role: 'ADMIN' },
  });

  const login = await request('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: (await prisma.user.findUnique({ where: { id: createdUserId }, select: { email: true } })).email,
      password: 'Password123!',
    }),
  });
  assert.equal(login.status, 200);
  const headers = {
    Authorization: `Bearer ${login.body.token}`,
    'Content-Type': 'application/json',
  };

  const users = await request('/api/users', { headers });
  assert.equal(users.status, 200);
  assert.ok(Array.isArray(users.body.users));

  const drivePayload = {
    title: 'Day Two Test Drive',
    slug: `day-two-test-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    location: 'Test Village',
    district: 'Test District',
    description: 'A test education drive created by the Day 2 smoke test.',
    startDate: '2026-12-12T09:00:00.000Z',
  };
  const drive = await request('/api/drives', {
    method: 'POST',
    headers,
    body: JSON.stringify(drivePayload),
  });
  assert.equal(drive.status, 201);
  createdDriveId = drive.body.drive.id;

  const driveList = await request('/api/drives', { headers });
  assert.equal(driveList.status, 200);
  assert.ok(driveList.body.drives.some((item) => item.id === createdDriveId));

  const updated = await request(`/api/drives/${createdDriveId}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ location: 'Updated Test Village' }),
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.drive.location, 'Updated Test Village');

  const removed = await request(`/api/drives/${createdDriveId}`, {
    method: 'DELETE',
    headers,
  });
  assert.equal(removed.status, 204);
  createdDriveId = null;
});
