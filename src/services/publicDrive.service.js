const prisma = require('../config/prisma');

async function listPublicDrives({ search, district } = {}) {
  const where = { isPublic: true };
  if (district) where.district = district;
  if (search) {
    where.OR = [
      { title: { contains: search } },
      { location: { contains: search } },
      { district: { contains: search } },
    ];
  }

  return prisma.drive.findMany({
    where,
    orderBy: { startDate: 'asc' },
    select: {
      title: true,
      slug: true,
      location: true,
      district: true,
      description: true,
      startDate: true,
      endDate: true,
    },
  });
}

async function getPublicDriveSchedule(slug) {
  return prisma.drive.findFirst({
    where: { slug, isPublic: true },
    select: {
      title: true,
      slug: true,
      location: true,
      district: true,
      description: true,
      startDate: true,
      endDate: true,
      shifts: {
        where: { status: 'SCHEDULED' },
        orderBy: { startTime: 'asc' },
        select: {
          title: true,
          startTime: true,
          endTime: true,
        },
      },
    },
  });
}

module.exports = { listPublicDrives, getPublicDriveSchedule };
