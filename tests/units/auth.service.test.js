jest.mock('../../src/security/password');
jest.mock('../../src/security/token');
jest.mock('../../src/repositories/user.repository');

const password = require('../../src/security/password');
const token = require('../../src/security/token');
const userRepository = require('../../src/repositories/user.repository');
const authService = require('../../src/services/auth.service');

beforeEach(() => jest.clearAllMocks());

test('register hashes the password and always creates a PLAYER', async () => {
  const user = { user_id: 1, role: 'player' };
  password.hash.mockResolvedValue('hashed-password');
  userRepository.create.mockResolvedValue(user);

  await expect(authService.register({
    school_id: '12345678',
    full_name: 'Test Player',
    email: 'player@example.test',
    password: 'Test-password-123',
    role: 'ADMIN',
  })).resolves.toBe(user);

  expect(userRepository.create).toHaveBeenCalledWith({
    school_id: '12345678',
    full_name: 'Test Player',
    email: 'player@example.test',
    password_hash: 'hashed-password',
    role: 'PLAYER',
  });
});

test('missing accounts and incorrect passwords produce identical login errors', async () => {
  userRepository.findForLogin
    .mockResolvedValueOnce(null)
    .mockResolvedValueOnce({ user_id: 2, password_hash: 'stored-hash' });
  password.matches.mockResolvedValue(false);

  const failures = [];
  for (const school_id of ['11112222', '33334444']) {
    try {
      await authService.login({ school_id, password: 'wrong-password' });
    } catch (error) {
      failures.push({ status: error.status, code: error.code, message: error.message });
    }
  }

  expect(failures).toEqual([
    { status: 401, code: 'INVALID_CREDENTIALS', message: 'School ID or password is incorrect.' },
    { status: 401, code: 'INVALID_CREDENTIALS', message: 'School ID or password is incorrect.' },
  ]);
});

test('login issues a bearer token when credentials match', async () => {
  const user = { user_id: 4, role: 'host', password_hash: 'stored-hash' };
  userRepository.findForLogin.mockResolvedValue(user);
  password.matches.mockResolvedValue(true);
  token.issue.mockReturnValue('signed-token');
  token.expiresIn.mockReturnValue(3600);

  await expect(authService.login({ school_id: '12345678', password: 'correct' }))
    .resolves.toMatchObject({
      token: 'signed-token',
      token_type: 'Bearer',
      expires_in: 3600,
      user,
    });
  expect(token.issue).toHaveBeenCalledWith({ user_id: 4, role: 'HOST' });
});
