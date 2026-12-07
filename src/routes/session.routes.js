 const { Router } = require('express');
const controller = require('../controllers/session.controller');
const rules = require('../validators/session.validator');
const validate = require('../middlewares/validate');
const requireUser = require('../middlewares/require-user');

const router = Router();

router.post('/', requireUser('HOST'), rules.createRules, validate, controller.create);
router.get('/:code', requireUser(), rules.codeRules, validate, controller.get);
router.patch('/:code', requireUser('HOST'), rules.statusRules, validate, controller.changeStatus);

// Players are a part of a session, so their URLs sit under it.
router.post('/:code/players', requireUser('PLAYER'), rules.joinRules, validate, controller.join);
router.get('/:code/players', requireUser(), rules.playerListRules, validate, controller.listPlayers);
router.get('/:code/question', requireUser(), rules.codeRules, validate, controller.currentQuestion);
router.post('/:code/answers', requireUser(), rules.answerRules, validate, controller.submitAnswer);
router.post(
  '/:code/reward-rounds/:rewardRoundId/claim',
  requireUser(),
  rules.rewardClaimRules,
  validate,
  controller.claimReward,
);
router.get('/:code/leaderboard', requireUser(), rules.leaderboardRules, validate, controller.leaderboard);

module.exports = router;