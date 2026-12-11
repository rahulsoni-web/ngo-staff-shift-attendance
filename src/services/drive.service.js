const prisma = require('../config/prisma');
const { AppError } = require('../utils/errors');

function slugify(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function listDrives({ district, isPublic, search } = {}) {
  const where = {};
  if (district) where.district = district;
  if (typeof isPublic === 'boolean') where.isPublic = isPublic;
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
  });
}

async function getDriveById(id) {
  const drive = await prisma.drive.findUnique({ where: { id } });
  if (!drive) {
    throw new AppError('Drive not found', 404);
  }
  return drive;
}

async function createDrive(data) {
  const slug = data.slug || slugify(data.title);
  if (!slug) {
    throw new AppError('Could not generate a valid slug from title', 400);
  }

  return prisma.drive.create({
    data: {
      title: data.title,
      slug,
      location: data.location,
      district: data.district,
      description: data.description,
      startDate: data.startDate,
      endDate: data.endDate ?? null,
      isPublic: data.isPublic ?? true,
    },
  });
}

async function updateDrive(id, data) {
  const existing = await getDriveById(id);

  const effectiveStart = data.startDate ?? existing.startDate;
  const effectiveEnd = data.endDate !== undefined ? data.endDate : existing.endDate;
  if (effectiveEnd && effectiveEnd < effectiveStart) {
    throw new AppError('endDate must be on or after startDate', 400);
  }

  return prisma.drive.update({
    where: { id },
    data,
  });
}

async function deleteDrive(id) {
  await getDriveById(id);
  await prisma.drive.delete({ where: { id } });
}

module.exports = {
  listDrives,
  getDriveById,
  createDrive,
  updateDrive,
  deleteDrive,
};
