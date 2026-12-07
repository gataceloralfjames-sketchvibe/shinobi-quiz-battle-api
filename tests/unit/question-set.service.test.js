jest.mock('../../src/repositories/question-set.repository');

const questionSetRepository = require('../../src/repositories/question-set.repository');
const questionSetService = require('../../src/services/question-set.service');

beforeEach(() => jest.clearAllMocks());

test('lists only the caller host sets', async () => {
  const result = { rows: [], count: 0 };
  questionSetRepository.findAndCountAllByHost.mockResolvedValue(result);

  await expect(questionSetService.list({ user_id: 5 }, { page: 1 })).resolves.toBe(result);
  expect(questionSetRepository.findAndCountAllByHost).toHaveBeenCalledWith(5, { page: 1 });
});

test('creates a set owned by the caller, ignoring a submitted owner', async () => {
  const set = { questionSetId: 2, hostId: 5 };
  questionSetRepository.create.mockResolvedValue(set);

  await expect(questionSetService.create(
    { title: 'New set', hostId: 99 },
    { user_id: 5 },
  )).resolves.toBe(set);
  expect(questionSetRepository.create).toHaveBeenCalledWith({ title: 'New set', hostId: 5 });
});

test('hides another host question set and rejects edits after a game uses it', async () => {
  questionSetRepository.findById.mockResolvedValueOnce({ questionSetId: 1, hostId: 9 });
  await expect(questionSetService.get(1, { user_id: 5 }))
    .rejects.toMatchObject({ status: 403, code: 'FORBIDDEN' });

  const frozen = { questionSetId: 2, hostId: 5 };
  questionSetRepository.findById.mockResolvedValueOnce(frozen);
  questionSetRepository.findGameUsingSet.mockResolvedValue({ sessionId: 12 });
  await expect(questionSetService.update(2, { title: 'Changed' }, { user_id: 5 }))
    .rejects.toMatchObject({ status: 409, code: 'QUESTION_SET_FROZEN' });
  expect(questionSetRepository.update).not.toHaveBeenCalled();
});

test('returns a not-found error for an unknown set', async () => {
  questionSetRepository.findById.mockResolvedValue(null);
  await expect(questionSetService.get(999, { user_id: 5 }))
    .rejects.toMatchObject({ status: 404, code: 'QUESTION_SET_NOT_FOUND' });
});
