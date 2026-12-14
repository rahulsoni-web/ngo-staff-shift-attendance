const attendanceService = require('../services/attendance.service');

async function listAttendance(req, res) {
  const attendance = await attendanceService.listAttendance(req.query, req.user);
  res.json({ attendance });
}

async function getAttendance(req, res) {
  const attendance = await attendanceService.getAttendance(req.params.shiftId, req.user);
  res.json({ attendance });
}

async function clockIn(req, res) {
  const attendance = await attendanceService.clockIn(req.params.shiftId, req.user);
  res.status(201).json({ attendance });
}

async function clockOut(req, res) {
  const attendance = await attendanceService.clockOut(req.params.shiftId, req.user, req.body);
  res.json({ attendance });
}

module.exports = { listAttendance, getAttendance, clockIn, clockOut };
