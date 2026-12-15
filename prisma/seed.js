require('dotenv/config');
const bcrypt = require('bcryptjs');
const prisma = require('../src/config/prisma');

function utcDayOffset(offset) {
  const day = new Date();
  return new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate() + offset));
}

async function upsertShift({ userId, driveId, title, startTime, endTime, status }) {
  const existing = await prisma.shift.findFirst({
    where: { userId, driveId, title },
    select: { id: true },
  });
  const data = { userId, driveId, title, startTime, endTime, status };
  if (existing) {
    return prisma.shift.update({ where: { id: existing.id }, data });
  }
  return prisma.shift.create({ data });
}

async function seedData() {
  const password = process.env.SEED_PASSWORD;
  if (!password || password.length < 12) {
    throw new Error('Set SEED_PASSWORD to a password of at least 12 characters before seeding.');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@ngo-demo.example' },
    update: { name: 'Demo Administrator', role: 'ADMIN', passwordHash, isActive: true },
    create: {
      name: 'Demo Administrator',
      email: 'admin@ngo-demo.example',
      passwordHash,
      role: 'ADMIN',
      designation: 'Program Administrator',
    },
  });
  const coordinator = await prisma.user.upsert({
    where: { email: 'coordinator@ngo-demo.example' },
    update: { name: 'Demo Coordinator', role: 'COORDINATOR', passwordHash, isActive: true },
    create: {
      name: 'Demo Coordinator',
      email: 'coordinator@ngo-demo.example',
      passwordHash,
      role: 'COORDINATOR',
      designation: 'Education Coordinator',
    },
  });
  const staff = await prisma.user.upsert({
    where: { email: 'staff@ngo-demo.example' },
    update: { name: 'Demo Field Educator', role: 'STAFF', passwordHash, isActive: true },
    create: {
      name: 'Demo Field Educator',
      email: 'staff@ngo-demo.example',
      passwordHash,
      role: 'STAFF',
      designation: 'Field Educator',
    },
  });

  const startDate = utcDayOffset(1);
  const endDate = utcDayOffset(15);
  const readingDrive = await prisma.drive.upsert({
    where: { slug: 'demo-rural-reading-drive' },
    update: {
      title: 'Rural Reading and Learning Drive',
      location: 'Community Learning Hall',
      district: 'North District',
      description: 'A community-led program supporting reading, tutoring, and foundational learning.',
      startDate,
      endDate,
      isPublic: true,
    },
    create: {
      title: 'Rural Reading and Learning Drive',
      slug: 'demo-rural-reading-drive',
      location: 'Community Learning Hall',
      district: 'North District',
      description: 'A community-led program supporting reading, tutoring, and foundational learning.',
      startDate,
      endDate,
      isPublic: true,
    },
  });
  const mobileDrive = await prisma.drive.upsert({
    where: { slug: 'demo-mobile-learning-center' },
    update: {
      title: 'Mobile Learning Center',
      location: 'Panchayat Resource Center',
      district: 'East District',
      description: 'A traveling education program connecting rural learners with books and digital resources.',
      startDate,
      endDate,
      isPublic: true,
    },
    create: {
      title: 'Mobile Learning Center',
      slug: 'demo-mobile-learning-center',
      location: 'Panchayat Resource Center',
      district: 'East District',
      description: 'A traveling education program connecting rural learners with books and digital resources.',
      startDate,
      endDate,
      isPublic: true,
    },
  });

  const previousDay = utcDayOffset(-1);
  const yesterdayCompletedShift = await upsertShift({
    userId: staff.id,
    driveId: readingDrive.id,
    title: 'Demo Completed Reading Session',
    startTime: new Date(previousDay.getTime() + 8 * 60 * 60 * 1000),
    endTime: new Date(previousDay.getTime() + 17 * 60 * 60 * 1000),
    status: 'COMPLETED',
  });
  await prisma.attendance.upsert({
    where: { shiftId: yesterdayCompletedShift.id },
    update: {
      clockIn: new Date(previousDay.getTime() + 8 * 60 * 60 * 1000),
      clockOut: new Date(previousDay.getTime() + 17 * 60 * 60 * 1000),
      status: 'PRESENT',
      workedMinutes: 540,
      overtimeMinutes: 60,
      notes: 'Seeded example attendance record.',
    },
    create: {
      shiftId: yesterdayCompletedShift.id,
      clockIn: new Date(previousDay.getTime() + 8 * 60 * 60 * 1000),
      clockOut: new Date(previousDay.getTime() + 17 * 60 * 60 * 1000),
      status: 'PRESENT',
      workedMinutes: 540,
      overtimeMinutes: 60,
      notes: 'Seeded example attendance record.',
    },
  });

  const tomorrow = utcDayOffset(1);
  await upsertShift({
    userId: staff.id,
    driveId: readingDrive.id,
    title: 'Reading and Literacy Support',
    startTime: new Date(tomorrow.getTime() + 9 * 60 * 60 * 1000),
    endTime: new Date(tomorrow.getTime() + 12 * 60 * 60 * 1000),
    status: 'SCHEDULED',
  });
  await upsertShift({
    userId: coordinator.id,
    driveId: mobileDrive.id,
    title: 'Mobile Learning Resource Orientation',
    startTime: new Date(tomorrow.getTime() + 10 * 60 * 60 * 1000),
    endTime: new Date(tomorrow.getTime() + 13 * 60 * 60 * 1000),
    status: 'SCHEDULED',
  });

  console.log('Seed data is ready.');
  console.log('Demo accounts: admin@ngo-demo.example, coordinator@ngo-demo.example, staff@ngo-demo.example');
  console.log('Use the SEED_PASSWORD value you supplied to sign in.');
  console.log(`Public drives: /drives/${readingDrive.slug} and /drives/${mobileDrive.slug}`);
}

if (require.main === module) {
  seedData()
    .catch((error) => {
      console.error('Database seeding failed:', error.message);
      process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
}

module.exports = { seedData, utcDayOffset };
