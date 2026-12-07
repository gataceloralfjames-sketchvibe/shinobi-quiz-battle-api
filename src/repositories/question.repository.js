const { Op } = require('sequelize');
const { Question } = require('../models');
const { toOffset } = require('../utils/paginate');

function findAndCountAllBySet(questionSetId, { page, limit, sort, order, q }) {
  const where = { questionSetId };
  if (q) where.text = { [Op.iLike]: `%${q}%` };
  return Question.findAndCountAll({
    where,
    order: [[sort || 'position', (order || 'asc').toUpperCase()]],
    ...toOffset({ page, limit }),
  });
}

function findById(questionId) {
  return Question.findByPk(questionId);
}

function maxPosition(questionSetId, transaction) {
  return Question.max('position', { where: { questionSetId }, transaction });
}

function create(data, transaction) {
  return Question.create(data, { transaction });
}

function update(question, changes) {
  return question.update(changes);
}

function remove(question) {
  return question.destroy();
}

module.exports = { create, findAndCountAllBySet, findById, maxPosition, remove, update };
