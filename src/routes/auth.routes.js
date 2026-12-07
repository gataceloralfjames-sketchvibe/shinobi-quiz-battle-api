const { Router } = require('express');
const controller = require('../controllers/auth.controller');
const requireUser = require('../middlewares/require-user');
const validate = require('../middlewares/validate');
const rules = require('../validators/auth.validator');

const router = Router();

router.post('/register', rules.registerRules, validate, controller.register);
router.post('/login', rules.loginRules, validate, controller.login);
router.get('/me', requireUser(), controller.me);

module.exports = router;
