const { Router } = require('express');
const controller = require('../controllers/question-set.controller');
const questionController = require('../controllers/question.controller');
const rules = require('../validators/question-set.validator');
const questionRules = require('../validators/question.validator');
const validate = require('../middlewares/validate');
const requireUser = require('../middlewares/require-user');
const uploadCover = require('../middlewares/upload-cover');

const router = Router();

router.use(requireUser('HOST'));

router.get('/', rules.listRules, validate, controller.list);
router.post('/', rules.createRules, validate, controller.create);
router.get('/:id', rules.idParam, rules.includeRules, validate, controller.get);
router.patch('/:id', rules.updateRules, validate, controller.update);
router.delete('/:id', rules.idParam, validate, controller.remove);
router.get('/:id/questions', rules.idParam, questionRules.listRules, validate, questionController.list);
router.post('/:id/questions', rules.idParam, questionRules.createRules, validate, questionController.create);
router.patch(
  '/:id/questions/:questionId',
  rules.idParam,
  questionRules.updateRules,
  validate,
  questionController.update,
);
router.delete(
  '/:id/questions/:questionId',
  rules.idParam,
  questionRules.questionIdParam,
  validate,
  questionController.remove,
);
router.put(
  '/:id/cover',
  rules.idParam,
  validate,
  controller.authorizeCover,
  uploadCover,
  controller.uploadCover,
);

module.exports = router;