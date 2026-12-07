jest.mock('../../src/models', () => ({
  sequelize: { transaction: jest.fn() },
}));
jest.mock('../../src/repositories/session.repository');
jest.mock('../../src/repositories/question-set.repository');
jest.mock('../../src/repositories/gameplay.repository');

const sessionRepository = require('../../src/repositories/session.repository');
const gameplayRepository = require('../../src/repositories/gameplay.repository');
const sessionService = require('../../src/services/session.service');

beforeEach(() => jest.clearAllMocks());

describe('pointsFor', () => {
  const question = { timeLimit: 20 };

  test('awards full points at zero elapsed time', () => {
    expect(sessionService.pointsFor(question, true, 0)).toBe(100);
  });

  test('awards zero at the time limit', () => {
    expect(sessionService.pointsFor(question, true, 20_000)).toBe(0);
  });

  test('awards half points halfway through the time limit', () => {
    expect(sessionService.pointsFor(question, true, 10_000)).toBe(50);
  });

  test('awards zero for wrong answers and answers after the time limit', () => {
    expect(sessionService.pointsFor(question, false, 0)).toBe(0);
    expect(sessionService.pointsFor(question, true, 20_001)).toBe(0);
  });
});

test('refuses an answer from an account without a seat before recording it', async () => {
  sessionRepository.findByJoinCode.mockResolvedValue({
    sessionId: 20,
    status: 'RUNNING',
    hostId: 1,
  });
  sessionRepository.findPlayer.mockResolvedValue(null);

  await expect(sessionService.submitAnswer(
    'ABC234',
    { question_id: 7, choice_id: 0 },
    { user_id: 9 },
  )).rejects.toMatchObject({ status: 403, code: 'FORBIDDEN' });

  expect(gameplayRepository.createAnswer).not.toHaveBeenCalled();
  expect(gameplayRepository.findQuestionAt).not.toHaveBeenCalled();
});
