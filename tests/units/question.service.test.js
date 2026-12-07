jest.mock('../../src/models', () => ({
  sequelize: { transaction: jest.fn() },
}));
jest.mock('../../src/repositories/question.repository');
jest.mock('../../src/services/question-set.service');

const { sequelize } = require('../../src/models');
const questionRepository = require('../../src/repositories/question.repository');
const questionSetService = require('../../src/services/question-set.service');
const questionService = require('../../src/services/question.service');

beforeEach(() => {
  jest.clearAllMocks();
  sequelize.transaction.mockImplementation((callback) => callback({ id: 'transaction' }));
});

test('creates a trimmed question and assigns the next position in a transaction', async () => {
  const data = {
    text: 'Which village?',
    choices: [
      { text: ' Leaf ', isCorrect: true },
      { text: ' Sand ', isCorrect: false },
    ],
  };
  const question = { questionId: 11 };
  questionRepository.maxPosition.mockResolvedValue(3);
  questionRepository.create.mockResolvedValue(question);

  await expect(questionService.create(8, data, { user_id: 5 })).resolves.toBe(question);
  expect(questionSetService.authorizeEdit).toHaveBeenCalledWith(8, { user_id: 5 });
  expect(questionRepository.create).toHaveBeenCalledWith({
    questionSetId: 8,
    text: 'Which village?',
    type: 'multiple-choice',
    choices: [
      { text: 'Leaf', isCorrect: true },
      { text: 'Sand', isCorrect: false },
    ],
    correctIndex: 0,
    timeLimit: 20,
    position: 4,
  }, { id: 'transaction' });
});

test('rejects updating a question that is not in the supplied set', async () => {
  questionRepository.findById.mockResolvedValue({ questionId: 2, questionSetId: 9 });

  await expect(questionService.update(8, 2, { text: 'Changed' }, { user_id: 5 }))
    .rejects.toMatchObject({ status: 404, code: 'QUESTION_NOT_FOUND' });
  expect(questionSetService.authorizeEdit).not.toHaveBeenCalled();
});
