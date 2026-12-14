const test = require('node:test');
const assert = require('node:assert/strict');

process.env.DATABASE_URL = 'file:./dev.db';

const prisma = require('../src/config/prisma');
const app = require('../src/app');

let server;
let baseUrl;
let user;
let publicDrive;
let privateDrive;

test.before(async () => {
  const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  user = await prisma.user.create({
    data: {
      name: '<Private Staff Name>',
      email: `day4-${suffix}@example.com`,
      passwordHash: 'test-hash',
    },
  });
  publicDrive = await prisma.drive.create({
    data: {
      title: 'Day Four Public Learning Drive',
      slug: `day-four-public-${suffix}`,
      location: 'Learning Hall',
      district: 'North District',
      description: 'Public information about a rural learning center.',
      startDate: new Date('2027-01-15T00:00:00.000Z'),
      isPublic: true,
    },
  });
  privateDrive = await prisma.drive.create({
    data: {
      title: 'Day Four Private Drive',
      slug: `day-four-private-${suffix}`,
      location: 'Private Location',
      district: 'South District',
      description: 'This drive is not public and must not appear in public pages.',
      startDate: new Date('2027-02-15T00:00:00.000Z'),
      isPublic: false,
    },
  });
  await prisma.shift.createMany({
    data: [
      {
        userId: user.id,
        driveId: publicDrive.id,
        title: 'Community Reading Session',
        startTime: new Date('2027-01-15T09:00:00.000Z'),
        endTime: new Date('2027-01-15T10:00:00.000Z'),
        notes: 'Internal staff note that must stay private.',
      },
      {
        userId: user.id,
        driveId: publicDrive.id,
        title: 'Cancelled Internal Activity',
        startTime: new Date('2027-01-15T11:00:00.000Z'),
        endTime: new Date('2027-01-15T12:00:00.000Z'),
        status: 'CANCELLED',
      },
    ],
  });

  await new Promise((resolve, reject) => {
    server = app.listen(0, '127.0.0.1', resolve);
    server.on('error', reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  if (publicDrive) await prisma.drive.delete({ where: { id: publicDrive.id } });
  if (privateDrive) await prisma.drive.delete({ where: { id: privateDrive.id } });
  if (user) await prisma.user.delete({ where: { id: user.id } });
  await prisma.$disconnect();
  if (server) await new Promise((resolve) => server.close(resolve));
});

test('public drive directory renders SEO metadata and hides private drives', async () => {
  const response = await fetch(`${baseUrl}/drives`);
  const html = await response.text();

  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /text\/html/);
  assert.match(html, /<title>Education Drives \| Rural Learning Drives<\/title>/);
  assert.match(html, /name="description"/);
  assert.match(html, /rel="canonical"/);
  assert.match(html, /Day Four Public Learning Drive/);
  assert.doesNotMatch(html, /Day Four Private Drive/);

  const filteredResponse = await fetch(`${baseUrl}/drives?district=North%20District`);
  const filteredHtml = await filteredResponse.text();
  assert.equal(filteredResponse.status, 200);
  assert.match(filteredHtml, /Day Four Public Learning Drive/);
  assert.doesNotMatch(filteredHtml, /Day Four Private Drive/);
});

test('public schedule shows scheduled activities without exposing staff or internal notes', async () => {
  const response = await fetch(`${baseUrl}/drives/${encodeURIComponent(publicDrive.slug)}`);
  const html = await response.text();

  assert.equal(response.status, 200);
  assert.match(html, /Day Four Public Learning Drive Schedule/);
  assert.match(html, /Community Reading Session/);
  assert.doesNotMatch(html, /Cancelled Internal Activity/);
  assert.doesNotMatch(html, /Private Staff Name/);
  assert.doesNotMatch(html, /Internal staff note/);

  const privateResponse = await fetch(`${baseUrl}/drives/${encodeURIComponent(privateDrive.slug)}`);
  assert.equal(privateResponse.status, 404);
  assert.match(await privateResponse.text(), /Drive not found/);
});
