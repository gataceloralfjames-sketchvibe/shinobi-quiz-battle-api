const { body } = require('express-validator');
const { pageRules, searchRule, sortRules } = require('./list.validator');

const schoolIdText = () => body('school_id')
  .exists().withMessage('school_id is required')
  .bail()
  .isString().withMessage('school_id must be text')

const schoolId = () => schoolIdText()
  .bail()
  .trim()
  .matches(/^\d{4}-?\d{4}$/).withMessage('school_id must contain eight digits, optionally separated by a hyphen');

const passwordText = () => body('password')
  .exists().withMessage('password is required')
  .bail()
  .isString().withMessage('password must be text');

const registerRules = [
  schoolId(),
  body('full_name')
    .exists().withMessage('full_name is required')
    .bail()
    .isString().withMessage('full_name must be text')
    .bail()
    .trim()
    .isLength({ min: 1, max: 100 }).withMessage('full_name must be 1 to 100 characters long'),
  body('email')
    .exists().withMessage('email is required')
    .bail()
    .isString().withMessage('email must be text')
    .bail()
    .trim()
    .isEmail().withMessage('email must be a valid email address')
    .bail()
    .isLength({ max: 100 }).withMessage('email must be at most 100 characters long')
    .normalizeEmail(),
  passwordText()
    .bail()
    .isLength({ min: 8, max: 72 }).withMessage('password must be 8 to 72 characters long')
    .bail()
    .matches(/(?=.*[A-Za-z])(?=.*\d)/).withMessage('password must contain a letter and a number')
    .bail()
    .custom((value) => {
      if (Buffer.byteLength(value, 'utf8') > 72) {
        throw new Error('password must be at most 72 bytes when encoded as UTF-8');
      }
      return true;
    }),
];

const loginRules = [schoolIdText(), passwordText()];
const roleRules = body('role')
  .exists().withMessage('role is required')
  .bail()
  .isString().withMessage('role must be text')
  .bail()
  .isIn(['PLAYER', 'HOST', 'ADMIN']).withMessage('role must be PLAYER, HOST or ADMIN');

const userListRules = [
  ...pageRules,
  ...sortRules(['user_id', 'school_id', 'full_name', 'email', 'role']),
  searchRule,
];

module.exports = { loginRules, registerRules, roleRules, userListRules };
