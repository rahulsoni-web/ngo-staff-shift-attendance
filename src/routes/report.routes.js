const { Router } = require('express');
const reportController = require('../controllers/report.controller');
const { authenticate } = require('../middleware/auth');
const { validateQuery } = require('../middleware/validate');
const { monthlyReportQuerySchema } = require('../validators/report.validator');

const router = Router();

router.use(authenticate);
router.get('/monthly', validateQuery(monthlyReportQuerySchema), reportController.monthlyReport);

module.exports = router;
