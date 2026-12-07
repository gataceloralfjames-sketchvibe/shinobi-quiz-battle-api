jest.mock('../../src/repositories/user.repository');

const userRepository = require('../../src/repositories/user.repository');
const userService = require('../../src/services/user.service');

beforeEach(() => jest.clearAllMocks());

test('lists users using the requested filters', async () => {
  const result = { rows: [], count: 0 };
  userRepository.findAndCountAll.mockResolvedValue(result);

  await expect(userService.list({ page: 2 })).resolves.toBe(result);
  expect(userRepository.findAndCountAll).toHaveBeenCalledWith({ page: 2 });
});

test('rejects changing the acting administrator role', async () => {
  await expect(userService.changeRole('12', 'HOST', { user_id: 12 }))
    .rejects.toMatchObject({ status: 409, code: 'CANNOT_CHANGE_OWN_ROLE' });
  expect(userRepository.findById).not.toHaveBeenCalled();
});

test('reports a missing user and updates a different user', async () => {
  userRepository.findById.mockResolvedValueOnce(null);
  await expect(userService.changeRole('44', 'HOST', { user_id: 12 }))
    .rejects.toMatchObject({ status: 404, code: 'USER_NOT_FOUND' });

  const user = { user_id: 44 };
  userRepository.findById.mockResolvedValueOnce(user);
  userRepository.update.mockResolvedValue(user);
  await expect(userService.changeRole('44', 'HOST', { user_id: 12 })).resolves.toBe(user);
  expect(userRepository.update).toHaveBeenCalledWith(user, { role: 'HOST' });
});
