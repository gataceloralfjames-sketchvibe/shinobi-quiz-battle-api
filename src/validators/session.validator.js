 const { body, param, query } = require('express-validator');
 const { pageRules, searchRule, sortRules } = require('./list.validator');

// The join code is in the URL, not the id: six letters or numbers, made uppercase.
const codeParam = () => param('code')
  .trim()
  .toUpperCase()
  .matches(/^[A-Z0-9]{6}$/).withMessage('the join code must be exactly 6 letters or numbers');

const questionSetId = () => body('questionSetId')    // questionSetId INTEGER NOT NULL
  .exists().withMessage('questionSetId is required')
  .bail()
  .isInt({ min: 1 }).withMessage('questionSetId must be a positive whole number')
  .toInt();

const timeLimit = () => body('timeLimit')            // timeLimit INTEGER, optional
  .optional({ nullable: true })
  .isInt({ min: 1 }).withMessage('timeLimit must be a positive whole number')
  .toInt();

const status = () => body('status')
  .optional()
  .isIn(['RUNNING', 'CLOSED']).withMessage('status must be RUNNING or CLOSED');

const currentPosition = () => body('current_position')
  .optional()
  .isInt({ min: 1 }).withMessage('current_position must be a positive whole number')
  .toInt();

const patchBody = body().custom((_, { req }) => {
  const keys = Object.keys(req.body || {});
  const allowed = ['status', 'current_position'];
  if (keys.length !== 1 || keys.some((key) => !allowed.includes(key))) {
    throw new Error('provide exactly one of status or current_position');
  }
  return true;
});

const answerBody = body().custom((_, { req }) => {
  const keys = Object.keys(req.body || {});
  if (keys.length !== 2 || keys.some((key) => !['question_id', 'choice_id'].includes(key))) {
    throw new Error('only question_id and choice_id are accepted');
  }
  return true;
});

const questionId = () => body('question_id')
  .exists().withMessage('question_id is required')
  .bail()
  .isInt({ min: 1 }).withMessage('question_id must be a positive whole number')
  .toInt();

const choiceId = () => body('choice_id')
  .exists().withMessage('choice_id is required')
  .bail()
  .isInt({ min: 0 }).withMessage('choice_id must be a non-negative whole number')
  .toInt();

const rewardRoundId = () => param('rewardRoundId')
  .isInt({ min: 1 }).withMessage('rewardRoundId must be a positive whole number')
  .toInt();

const rewardObjectId = () => body('object_id')
  .exists().withMessage('object_id is required')
  .bail()
  .isInt({ min: 1 }).withMessage('object_id must be a positive whole number')
  .toInt();

const rewardClaimBody = body().custom((_, { req }) => {
  const keys = Object.keys(req.body || {});
  if (keys.length !== 1 || keys[0] !== 'object_id') {
    throw new Error('only object_id is accepted');
  }
  return true;
});

const leaderboardLimit = query('limit')
  .optional()
  .isInt({ min: 1, max: 100 }).withMessage('limit must be a whole number from 1 to 100')
  .toInt();

const nickname = () => body('nickname')              // nickname VARCHAR NOT NULL
  .exists().withMessage('nickname is required')
  .bail()
  .isString().withMessage('nickname must be text')
  .bail()
  .trim()
  .isLength({ min: 2, max: 30 }).withMessage('nickname must be 2 to 30 characters long');

const avatar = () => body('avatar')                  // avatar VARCHAR, optional
  .optional({ nullable: true })
  .isString().withMessage('avatar must be text')
  .bail()
  .trim()
  .isLength({ max: 255 }).withMessage('avatar must be at most 255 characters long');

const createRules = [questionSetId(), timeLimit()];

// For routes that only need the code (GET /:code, GET /:code/players).
const codeRules = [codeParam()];
const playerListRules = [
  codeParam(),
  ...pageRules,
  ...sortRules(['playerId', 'nickname', 'chakra']),
  searchRule,
];

// PATCH /:code
const statusRules = [codeParam(), status(), currentPosition(), patchBody];

// POST /:code/players. The code comes from the URL; the user comes from the login token.
const joinRules = [codeParam(), nickname(), avatar()];

const answerRules = [codeParam(), answerBody, questionId(), choiceId()];
const rewardClaimRules = [codeParam(), rewardRoundId(), rewardClaimBody, rewardObjectId()];
const leaderboardRules = [codeParam(), leaderboardLimit];

module.exports = {
  answerRules,
  codeRules,
  createRules,
  joinRules,
  leaderboardRules,
  playerListRules,
  rewardClaimRules,
  statusRules,
};