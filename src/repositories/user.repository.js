const { Op } = require('sequelize');
const { User } = require('../models');
const { toOffset } = require('../utils/paginate');

function findBySchoolId(schoolId) {
  return User.findOne({ where: { school_id: schoolId } });
}

// The ONLY query that reads the password hash: login needs it to compare.
function findForLogin(schoolId) {
  return User.scope('withPassword').findOne({ where: { school_id: schoolId } });
}

function findById(userId) {
  return User.findByPk(userId);
}

function findAndCountAll({ page, limit, sort, order, q }) {
  const where = {};
  if (q) {
    where[Op.or] = ['school_id', 'full_name', 'email', 'role']
      .map((field) => ({ [field]: { [Op.iLike]: `%${q}%` } }));
  }
  return User.findAndCountAll({
    where,
    order: [[sort || 'user_id', (order || 'asc').toUpperCase()]],
    ...toOffset({ page, limit }),
  });
}

function create(data) {
  return User.create(data);
}

function update(user, changes) {
  return user.update(changes);
}

module.exports = { findBySchoolId, findForLogin, findById, findAndCountAll, create, update };
