const password = require('../security/password');
const token = require('../security/token');
const userRepository = require('../repositories/user.repository');
const { unauthorized } = require('../errors/app-error');

function apiRole(role) {
  return role.toUpperCase();
}

async function register(data) {
  const passwordHash = await password.hash(data.password);
  return userRepository.create({
    school_id: data.school_id,
    full_name: data.full_name,
    email: data.email,
    password_hash: passwordHash,
    role: 'PLAYER',
  });
}

async function login({ school_id, password: plain }) {
  const user = await userRepository.findForLogin(school_id);
  const matches = await password.matches(plain, user ? user.password_hash : null);
  if (!matches) {
    throw unauthorized('School ID or password is incorrect.', 'INVALID_CREDENTIALS');
  }

  const accessToken = token.issue({ user_id: user.user_id, role: apiRole(user.role) });
  return {
    token: accessToken,
    token_type: 'Bearer',
    expires_in: token.expiresIn(accessToken),
    user,
  };
}

module.exports = { login, register };
