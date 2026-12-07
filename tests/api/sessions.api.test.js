const { app, request, bearer } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

afterAll(() => sequelize.close());

let hostToken;
let playerToken;
let otherPlayerToken;

beforeAll(async () => {
  hostToken = await bearer('24179712');
  playerToken = await bearer('24179723');
  otherPlayerToken = await bearer('24179795');
});

async function createPlayableSession(questionCount = 1) {
  const set = await request(app).post('/api/v1/question-sets')
    .set('Authorization', hostToken)
    .send({ title: `Play set ${Date.now()}-${Math.random()}`, subject: 'Testing' });
  if (set.status !== 201) throw new Error(`question set setup failed: ${set.status}`);

  const questions = [];
  for (let position = 0; position < questionCount; position += 1) {
    const question = await request(app).post(`/api/v1/question-sets/${set.body.id}/questions`)
      .set('Authorization', hostToken)
      .send({
        text: `Question ${position + 1}`,
        choices: [
          { text: 'Correct choice', isCorrect: true },
          { text: 'Incorrect choice', isCorrect: false },
        ],
        timeLimit: 20,
      });
    if (question.status !== 201) throw new Error(`question setup failed: ${question.status}`);
    questions.push(question.body.question);
  }

  const session = await request(app).post('/api/v1/sessions')
    .set('Authorization', hostToken)
    .send({ questionSetId: set.body.id });
  if (session.status !== 201) throw new Error(`session setup failed: ${session.status}`);
  return { session: session.body, questions };
}

async function startSession(code) {
  return request(app).patch(`/api/v1/sessions/${code}`)
    .set('Authorization', hostToken)
    .send({ status: 'RUNNING' });
}

async function joinSession(code) {
  return request(app).post(`/api/v1/sessions/${code}/players`)
    .set('Authorization', playerToken)
    .send({ nickname: `Player-${Date.now()}` });
}

test('creates a session for a host and enforces authentication, role, and input checks', async () => {
  const created = await request(app).post('/api/v1/sessions')
    .set('Authorization', hostToken)
    .send({ questionSetId: 1 });
  expect(created.status).toBe(201);
  expect(created.body.status).toBe('WAITING');

  const unauthenticated = await request(app).post('/api/v1/sessions')
    .send({ questionSetId: 1 });
  expect(unauthenticated.status).toBe(401);
  expect(unauthenticated.body.error.code).toBe('AUTH_REQUIRED');

  const forbidden = await request(app).post('/api/v1/sessions')
    .set('Authorization', playerToken)
    .send({ questionSetId: 1 });
  expect(forbidden.status).toBe(403);
  expect(forbidden.body.error.code).toBe('FORBIDDEN');

  const invalid = await request(app).post('/api/v1/sessions')
    .set('Authorization', hostToken)
    .send({ questionSetId: -1 });
  expect(invalid.status).toBe(400);
  expect(invalid.body.error.code).toBe('VALIDATION_FAILED');
});

test('returns 404 for an unknown session and 400 for an invalid join code', async () => {
  const missing = await request(app).get('/api/v1/sessions/ABC234')
    .set('Authorization', playerToken);
  expect(missing.status).toBe(404);
  expect(missing.body.error.code).toBe('SESSION_NOT_FOUND');

  const invalid = await request(app).get('/api/v1/sessions/bad')
    .set('Authorization', playerToken);
  expect(invalid.status).toBe(400);
  expect(invalid.body.error.code).toBe('VALIDATION_FAILED');
});

test('advances one question at a time and rejects skipping or repeating a position', async () => {
  const { session } = await createPlayableSession(3);
  expect((await startSession(session.joinCode)).status).toBe(200);

  for (const current_position of [3, 1]) {
    const response = await request(app).patch(`/api/v1/sessions/${session.joinCode}`)
      .set('Authorization', hostToken)
      .send({ current_position });
    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('NOT_NEXT_QUESTION');
  }

  const next = await request(app).patch(`/api/v1/sessions/${session.joinCode}`)
    .set('Authorization', hostToken)
    .send({ current_position: 2 });
  expect(next.status).toBe(200);
  expect(next.body.current_position).toBe(2);
});

test('returns NO_MORE_QUESTIONS when advancing past the last question', async () => {
  const { session } = await createPlayableSession(2);
  await startSession(session.joinCode);
  const lastQuestion = await request(app).patch(`/api/v1/sessions/${session.joinCode}`)
    .set('Authorization', hostToken)
    .send({ current_position: 2 });
  expect(lastQuestion.status).toBe(200);

  const beyondLast = await request(app).patch(`/api/v1/sessions/${session.joinCode}`)
    .set('Authorization', hostToken)
    .send({ current_position: 3 });
  expect(beyondLast.status).toBe(409);
  expect(beyondLast.body.error.code).toBe('NO_MORE_QUESTIONS');
});

test('checks running status, seating, current question, and choice in order', async () => {
  const { session, questions } = await createPlayableSession();
  const answer = { question_id: questions[0].id, choice_id: 0 };

  const notRunning = await request(app).post(`/api/v1/sessions/${session.joinCode}/answers`)
    .set('Authorization', playerToken)
    .send(answer);
  expect(notRunning.status).toBe(409);
  expect(notRunning.body.error.code).toBe('SESSION_NOT_RUNNING');

  await joinSession(session.joinCode);
  await startSession(session.joinCode);
  const notSeated = await request(app).post(`/api/v1/sessions/${session.joinCode}/answers`)
    .set('Authorization', otherPlayerToken)
    .send(answer);
  expect(notSeated.status).toBe(403);
  expect(notSeated.body.error.code).toBe('FORBIDDEN');

  const wrongQuestion = await request(app).post(`/api/v1/sessions/${session.joinCode}/answers`)
    .set('Authorization', playerToken)
    .send({ question_id: 999999, choice_id: 0 });
  expect(wrongQuestion.status).toBe(409);
  expect(wrongQuestion.body.error.code).toBe('NOT_CURRENT_QUESTION');

  const wrongChoice = await request(app).post(`/api/v1/sessions/${session.joinCode}/answers`)
    .set('Authorization', playerToken)
    .send({ question_id: questions[0].id, choice_id: 9 });
  expect(wrongChoice.status).toBe(400);
  expect(wrongChoice.body.error.code).toBe('INVALID_CHOICE');
});

test('returns only public choices and records a correct answer once with a reward round', async () => {
  const { session, questions } = await createPlayableSession();
  await joinSession(session.joinCode);
  await startSession(session.joinCode);

  const currentQuestion = await request(app).get(`/api/v1/sessions/${session.joinCode}/question`)
    .set('Authorization', playerToken);
  expect(currentQuestion.status).toBe(200);
  expect(currentQuestion.body.choices).toEqual([
    { id: 0, text: 'Correct choice' },
    { id: 1, text: 'Incorrect choice' },
  ]);
  expect(JSON.stringify(currentQuestion.body)).not.toContain('isCorrect');

  const answer = await request(app).post(`/api/v1/sessions/${session.joinCode}/answers`)
    .set('Authorization', playerToken)
    .send({ question_id: questions[0].id, choice_id: 0 });
  expect(answer.status).toBe(201);
  expect(answer.body.is_correct).toBe(true);
  expect(answer.body.reward_round.objects).toHaveLength(3);

  const duplicate = await request(app).post(`/api/v1/sessions/${session.joinCode}/answers`)
    .set('Authorization', playerToken)
    .send({ question_id: questions[0].id, choice_id: 0 });
  expect(duplicate.status).toBe(409);
  expect(duplicate.body.error.code).toBe('DUPLICATE_ANSWER');

  const reward = answer.body.reward_round;
  const claimed = await request(app)
    .post(`/api/v1/sessions/${session.joinCode}/reward-rounds/${reward.id}/claim`)
    .set('Authorization', playerToken)
    .send({ object_id: reward.objects[0].id });
  expect(claimed.status).toBe(200);
  expect(claimed.body.chakra_change).toBeGreaterThanOrEqual(-10);
  expect(claimed.body.chakra_change).toBeLessThanOrEqual(25);

  const secondClaim = await request(app)
    .post(`/api/v1/sessions/${session.joinCode}/reward-rounds/${reward.id}/claim`)
    .set('Authorization', playerToken)
    .send({ object_id: reward.objects[0].id });
  expect(secondClaim.status).toBe(409);
  expect(secondClaim.body.error.code).toBe('REWARD_ALREADY_CLAIMED');
});

test('returns a tie-aware leaderboard to a seated player', async () => {
  const response = await request(app).get('/api/v1/sessions/418263/leaderboard?limit=10')
    .set('Authorization', await bearer('24179723'));

  expect(response.status).toBe(200);
  expect(response.body.map((player) => player.rank)).toEqual([1, 2, 3, 4]);
  expect(response.body[0].ninja_rank).toBe('Kage');
});
