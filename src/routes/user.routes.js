const { Router } = require('express');
const controller = require('../controllers/user.controller');
const requireUser = require('../middlewares/require-user');
const validate = require('../middlewares/validate');
const { param } = require('express-validator');
const { roleRules, userListRules } = require('../validators/auth.validator');

const router = Router();

router.use(requireUser('ADMIN'));

router.get('/', userListRules, validate, controller.list);
router.patch(
  '/:id/role',
  [
    param('id')
      .isInt({ min: 1 }).withMessage('id must be a positive whole number')
      .toInt(),
    roleRules,
  ],
  validate,
  controller.changeRole,
);

module.exports = router;
