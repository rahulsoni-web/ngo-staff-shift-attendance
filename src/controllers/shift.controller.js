const shiftService = require('../services/shift.service');

async function listShifts(req, res) {
  const shifts = await shiftService.listShifts(req.query, req.user);
  res.json({ shifts });
}

async function getShift(req, res) {
  const shift = await shiftService.getShift(req.params.id, req.user);
  res.json({ shift });
}

async function createShift(req, res) {
  const shift = await shiftService.createShift(req.body);
  res.status(201).json({ shift });
}

async function updateShift(req, res) {
  const shift = await shiftService.updateShift(req.params.id, req.body);
  res.json({ shift });
}

async function deleteShift(req, res) {
  await shiftService.deleteShift(req.params.id);
  res.status(204).send();
}

module.exports = { listShifts, getShift, createShift, updateShift, deleteShift };
