const { Router } = require('express');
const attendanceController = require('../controllers/attendance.controller');
const { authenticate } = require('../middleware/auth');
const { validateBody, validateParams, validateQuery } = require('../middleware/validate');
const {
  attendanceShiftParamSchema,
  listAttendanceQuerySchema,
  clockOutSchema,
} = require('../validators/attendance.validator');

const router = Router();

router.use(authenticate);
router.get('/', validateQuery(listAttendanceQuerySchema), attendanceController.listAttendance);
router.get(
  '/:shiftId',
  validateParams(attendanceShiftParamSchema),
  attendanceController.getAttendance
);
router.post(
  '/:shiftId/clock-in',
  validateParams(attendanceShiftParamSchema),
  attendanceController.clockIn
);
router.post(
  '/:shiftId/clock-out',
  validateParams(attendanceShiftParamSchema),
  validateBody(clockOutSchema),
  attendanceController.clockOut
);

module.exports = router;
