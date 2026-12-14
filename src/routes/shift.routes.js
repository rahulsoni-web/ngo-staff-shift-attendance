const { Router } = require('express');
const shiftController = require('../controllers/shift.controller');
const { authenticate, authorize } = require('../middleware/auth');
const { validateBody, validateParams, validateQuery } = require('../middleware/validate');
const { idParamSchema } = require('../validators/common');
const {
  createShiftSchema,
  updateShiftSchema,
  listShiftsQuerySchema,
} = require('../validators/shift.validator');

const router = Router();

router.use(authenticate);
router.get('/', validateQuery(listShiftsQuerySchema), shiftController.listShifts);
router.get('/:id', validateParams(idParamSchema), shiftController.getShift);
router.post(
  '/',
  authorize('ADMIN', 'COORDINATOR'),
  validateBody(createShiftSchema),
  shiftController.createShift
);
router.patch(
  '/:id',
  authorize('ADMIN', 'COORDINATOR'),
  validateParams(idParamSchema),
  validateBody(updateShiftSchema),
  shiftController.updateShift
);
router.delete(
  '/:id',
  authorize('ADMIN', 'COORDINATOR'),
  validateParams(idParamSchema),
  shiftController.deleteShift
);

module.exports = router;
