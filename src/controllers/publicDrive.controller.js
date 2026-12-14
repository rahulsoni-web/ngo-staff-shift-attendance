const publicDriveService = require('../services/publicDrive.service');

function getBaseUrl(req) {
  return `${req.protocol}://${req.get('host')}`;
}

async function listDrives(req, res) {
  const search = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const district = typeof req.query.district === 'string' ? req.query.district.trim() : '';
  const drives = await publicDriveService.listPublicDrives({ search, district });

  res.render('pages/drives', {
    pageTitle: 'Education Drives',
    pageDescription: 'Explore public rural education drives and learning centers.',
    canonicalUrl: `${getBaseUrl(req)}/drives`,
    drives,
    search,
    district,
  });
}

async function driveSchedule(req, res) {
  const drive = await publicDriveService.getPublicDriveSchedule(req.params.slug);
  if (!drive) {
    res.status(404).render('pages/not-found', {
      pageTitle: 'Drive Not Found',
      pageDescription: 'The requested public education drive could not be found.',
      canonicalUrl: `${getBaseUrl(req)}/drives/${encodeURIComponent(req.params.slug)}`,
    });
    return;
  }

  res.render('pages/drive-schedule', {
    pageTitle: `${drive.title} Schedule`,
    pageDescription: `${drive.title} in ${drive.district}: location, dates, and scheduled activities.`,
    canonicalUrl: `${getBaseUrl(req)}/drives/${encodeURIComponent(drive.slug)}`,
    drive,
  });
}

module.exports = { listDrives, driveSchedule };
