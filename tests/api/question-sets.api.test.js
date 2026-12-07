const { app, request, bearer } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

afterAll(() => sequelize.close());

let hostToken;
let otherHostToken;
let playerToken;

beforeAll(async () => {
  hostToken = await bearer('24179712');
  otherHostToken = await bearer('24179333');
  playerToken = await bearer('24179723');
});

async function createSet(token = hostToken) {
  return request(app).post('/api/v1/question-sets')
    .set('Authorization', token)
    .send({ title: `Fresh set ${Date.now()}-${Math.random()}`, subject: 'Testing' });
}

test('creates a question set owned by the authenticated host', async () => {
  const response = await createSet();
  expect(response.status).toBe(201);
  expect(response.body.hostId).toBeGreaterThan(0);
});

test('requires a host account and validates new set data', async () => {
  const unauthenticated = await request(app).post('/api/v1/question-sets')
    .send({ title: 'Valid title', subject: 'Testing' });
  expect(unauthenticated.status).toBe(401);
  expect(unauthenticated.body.error.code).toBe('AUTH_REQUIRED');

  const forbidden = await request(app).post('/api/v1/question-sets')
    .set('Authorization', playerToken)
    .send({ title: 'Valid title', subject: 'Testing' });
  expect(forbidden.status).toBe(403);
  expect(forbidden.body.error.code).toBe('FORBIDDEN');

  const invalid = await request(app).post('/api/v1/question-sets')
    .set('Authorization', hostToken)
    .send({ title: 'x', subject: '' });
  expect(invalid.status).toBe(400);
  expect(invalid.body.error.code).toBe('VALIDATION_FAILED');
});

test('returns not found for a missing set and forbids another host from reading a set', async () => {
  const missing = await request(app).get('/api/v1/question-sets/999999999')
    .set('Authorization', hostToken);
  expect(missing.status).toBe(404);
  expect(missing.body.error.code).toBe('QUESTION_SET_NOT_FOUND');

  const created = await createSet();
  const otherHost = await request(app).get(`/api/v1/question-sets/${created.body.id}`)
    .set('Authorization', otherHostToken);
  expect(otherHost.status).toBe(403);
  expect(otherHost.body.error.code).toBe('FORBIDDEN');
});

test('freezes metadata after a game is created from the set', async () => {
  const created = await createSet();
  const session = await request(app).post('/api/v1/sessions')
    .set('Authorization', hostToken)
    .send({ questionSetId: created.body.id });
  expect(session.status).toBe(201);

  const response = await request(app).patch(`/api/v1/question-sets/${created.body.id}`)
    .set('Authorization', hostToken)
    .send({ title: 'Changed title' });
  expect(response.status).toBe(409);
  expect(response.body.error.code).toBe('QUESTION_SET_FROZEN');
});
