const { Op } = require('sequelize');
const { GameSession, Question, QuestionSet } = require('../models');
const { toOffset } = require('../utils/paginate');

function findAndCountAllByHost(hostId, { page, limit, sort, order, q }) {
  const where = { hostId };
  if (q) {
    where[Op.or] = [
      { title: { [Op.iLike]: `%${q}%` } },
      { subject: { [Op.iLike]: `%${q}%` } },
    ];
  }
  return QuestionSet.findAndCountAll({
    where,
    order: [[sort || 'questionSetId', (order || 'asc').toUpperCase()]],
    ...toOffset({ page, limit }),
  });
}

function findById(id, { includeQuestions = false } = {}) {
  const options = {};
  if (includeQuestions) {
    options.include = [{ model: Question, as: 'questions' }];
    options.order = [[{ model: Question, as: 'questions' }, 'position', 'ASC']];
  }
  return QuestionSet.findByPk(id, options);
}
function create(data) {
  return QuestionSet.create(data);
}
function update(questionSet, changes) {
  return questionSet.update(changes);
}
function remove(questionSet) {
  return questionSet.destroy();
}

function findGameUsingSet(questionSetId) {
  return GameSession.findOne({ attributes: ['sessionId'], where: { questionSetId } });
}

module.exports = {
  create,
  findAndCountAllByHost,
  findById,
  findGameUsingSet,
  remove,
  update,
};