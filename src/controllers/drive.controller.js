const driveService = require('../services/drive.service');

async function listDrives(req, res) {
  const drives = await driveService.listDrives(req.query);
  res.json({ drives });
}

async function getDrive(req, res) {
  const drive = await driveService.getDriveById(req.params.id);
  res.json({ drive });
}

async function createDrive(req, res) {
  const drive = await driveService.createDrive(req.body);
  res.status(201).json({ drive });
}

async function updateDrive(req, res) {
  const drive = await driveService.updateDrive(req.params.id, req.body);
  res.json({ drive });
}

async function deleteDrive(req, res) {
  await driveService.deleteDrive(req.params.id);
  res.status(204).send();
}

module.exports = {
  listDrives,
  getDrive,
  createDrive,
  updateDrive,
  deleteDrive,
};
