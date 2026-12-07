const { app, request, bearer } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

afterAll(() => sequelize.close());

let hostToken;
let playerToken;

beforeAll(async () => {
  hostToken = await bearer('24179712');
  playerToken = await bearer('24179723');
});

async function createSet() {
  return request(app).post('/api/v1/question-sets')
    .set('Authorization', hostToken)
    .send({ title: `Question set ${Date.now()}-${Math.random()}`, subject: 'Testing' });
}

const validQuestion = {
  text: 'Which village?',
  choices: [
    { text: 'Hidden Leaf', isCorrect: true },
    { text: 'Hidden Sand', isCorrect: false },
  ],
};

test('creates a question with choices and an assigned position', async () => {
  const set = await createSet();
  const response = await request(app).post(`/api/v1/question-sets/${set.body.id}/questions`)
    .set('Authorization', hostToken)
    .send(validQuestion);

  expect(response.status).toBe(201);
  expect(response.body.question.position).toBe(1);
  expect(response.body.question.correctIndex).toBe(0);
});

test('returns 400 when two choices are marked correct', async () => {
  const set = await createSet();
  const response = await request(app).post(`/api/v1/question-sets/${set.body.id}/questions`)
    .set('Authorization', hostToken)
    .send({
      ...validQuestion,
      choices: [
        { text: 'First', isCorrect: true },
        { text: 'Second', isCorrect: true },
      ],
    });

  expect(response.status).toBe(400);
  expect(response.body.error.code).toBe('VALIDATION_FAILED');
});

test('requires an authenticated host and rejects an unknown question set', async () => {
  const unauthenticated = await request(app).post('/api/v1/question-sets/1/questions')
    .send(validQuestion);
  expect(unauthenticated.status).toBe(401);
  expect(unauthenticated.body.error.code).toBe('AUTH_REQUIRED');

  const forbidden = await request(app).post('/api/v1/question-sets/1/questions')
    .set('Authorization', playerToken)
    .send(validQuestion);
  expect(forbidden.status).toBe(403);
  expect(forbidden.body.error.code).toBe('FORBIDDEN');

  const missing = await request(app).post('/api/v1/question-sets/999999999/questions')
    .set('Authorization', hostToken)
    .send(validQuestion);
  expect(missing.status).toBe(404);
  expect(missing.body.error.code).toBe('QUESTION_SET_NOT_FOUND');
});

test('rejects question creation after a set is used by a game', async () => {
  const set = await createSet();
  const session = await request(app).post('/api/v1/sessions')
    .set('Authorization', hostToken)
    .send({ questionSetId: set.body.id });
  expect(session.status).toBe(201);

  const response = await request(app).post(`/api/v1/question-sets/${set.body.id}/questions`)
    .set('Authorization', hostToken)
    .send(validQuestion);
  expect(response.status).toBe(409);
  expect(response.body.error.code).toBe('QUESTION_SET_FROZEN');
});
