const { Router } = require('express');
const userController = require('../controllers/user.controller');
const { authenticate, authorize } = require('../middleware/auth');
const { validateBody, validateParams, validateQuery } = require('../middleware/validate');
const { idParamSchema } = require('../validators/common');
const {
  createUserSchema,
  updateUserSchema,
  listUsersQuerySchema,
} = require('../validators/user.validator');

const router = Router();

router.use(authenticate);

router.get(
  '/',
  authorize('ADMIN', 'COORDINATOR'),
  validateQuery(listUsersQuerySchema),
  userController.listUsers
);
router.get(
  '/:id',
  authorize('ADMIN', 'COORDINATOR'),
  validateParams(idParamSchema),
  userController.getUser
);
router.post(
  '/',
  authorize('ADMIN'),
  validateBody(createUserSchema),
  userController.createUser
);
router.patch(
  '/:id',
  authorize('ADMIN'),
  validateParams(idParamSchema),
  validateBody(updateUserSchema),
  userController.updateUser
);
router.delete(
  '/:id',
  authorize('ADMIN'),
  validateParams(idParamSchema),
  userController.deleteUser
);

module.exports = router;
