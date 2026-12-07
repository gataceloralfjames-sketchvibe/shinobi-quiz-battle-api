const { body, param } = require('express-validator');
const { pageRules, searchRule, sortRules } = require('./list.validator');

const questionIdParam = param('questionId')
  .isInt({ min: 1 }).withMessage('questionId must be a positive whole number')
  .toInt();

const textRule = () => body('text')
  .exists().withMessage('text is required')
  .bail()
  .isString().withMessage('text must be text')
  .bail()
  .trim()
  .isLength({ min: 1, max: 2000 }).withMessage('text must be 1 to 2000 characters long');

const choicesRule = () => body('choices')
  .exists().withMessage('choices are required')
  .bail()
  .isArray({ min: 2, max: 6 }).withMessage('choices must contain 2 to 6 items')
  .bail()
  .custom((choices) => {
    if (choices.some((choice) =>
      !choice ||
      typeof choice !== 'object' ||
      typeof choice.text !== 'string' ||
      choice.text.trim().length < 1 ||
      choice.text.trim().length > 200 ||
      typeof choice.isCorrect !== 'boolean'
    )) {
      throw new Error('each choice needs text (1 to 200 characters) and a boolean isCorrect');
    }
    if (choices.filter((choice) => choice.isCorrect).length !== 1) {
      throw new Error('exactly one choice must have isCorrect set to true');
    }
    return true;
  });

const timeLimitRule = () => body('timeLimit')
  .optional()
  .isInt({ min: 1, max: 3600 }).withMessage('timeLimit must be a whole number from 1 to 3600')
  .toInt();

const listRules = [
  ...pageRules,
  ...sortRules(['position', 'questionId', 'text']),
  searchRule,
];

const createRules = [textRule(), choicesRule(), timeLimitRule()];
const updateRules = [
  questionIdParam,
  textRule().optional(),
  choicesRule().optional(),
  timeLimitRule(),
  body().custom((value) => {
    const sent = Object.keys(value || {});
    if (!sent.some((key) => ['text', 'choices', 'timeLimit'].includes(key))) {
      throw new Error('send at least one of: text, choices, timeLimit');
    }
    return true;
  }),
];

module.exports = { createRules, listRules, questionIdParam, updateRules };
