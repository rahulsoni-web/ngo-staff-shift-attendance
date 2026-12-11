const { Router } = require('express');
const driveController = require('../controllers/drive.controller');
const { authenticate, authorize } = require('../middleware/auth');
const { validateBody, validateParams, validateQuery } = require('../middleware/validate');
const { idParamSchema } = require('../validators/common');
const {
  createDriveSchema,
  updateDriveSchema,
  listDrivesQuerySchema,
} = require('../validators/drive.validator');

const router = Router();

router.use(authenticate);

router.get('/', validateQuery(listDrivesQuerySchema), driveController.listDrives);
router.get('/:id', validateParams(idParamSchema), driveController.getDrive);
router.post(
  '/',
  authorize('ADMIN', 'COORDINATOR'),
  validateBody(createDriveSchema),
  driveController.createDrive
);
router.patch(
  '/:id',
  authorize('ADMIN', 'COORDINATOR'),
  validateParams(idParamSchema),
  validateBody(updateDriveSchema),
  driveController.updateDrive
);
router.delete(
  '/:id',
  authorize('ADMIN'),
  validateParams(idParamSchema),
  driveController.deleteDrive
);

module.exports = router;
