const userRepository = require('../repositories/user.repository');
const { notFound, conflict } = require('../errors/app-error');

function list(filters) {
  return userRepository.findAndCountAll(filters);
}

async function changeRole(userId, role, actor) {
  if (Number(userId) === actor.user_id) {
    throw conflict('CANNOT_CHANGE_OWN_ROLE', 'Administrators cannot change their own role.');
  }

  const user = await userRepository.findById(userId);
  if (!user) throw notFound('USER_NOT_FOUND', `No user has the id ${userId}.`);
  return userRepository.update(user, { role });
}

module.exports = { changeRole, list };
