const { Router } = require('express');
const publicDriveController = require('../controllers/publicDrive.controller');

const router = Router();

router.get('/', publicDriveController.listDrives);
router.get('/:slug', publicDriveController.driveSchedule);

module.exports = router;
