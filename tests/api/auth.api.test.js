const { app, request, bearer } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

afterAll(() => sequelize.close());

function uniqueSchoolId() {
  const first = String(1000 + Math.floor(Math.random() * 9000));
  const second = String(1000 + Math.floor(Math.random() * 9000));
  return `${first}${second}`;
}

test('registers a player with a generated school ID', async () => {
  const schoolId = uniqueSchoolId();
  const response = await request(app).post('/api/v1/auth/register').send({
    school_id: schoolId,
    full_name: 'Test Player',
    email: `${schoolId}@example.test`,
    password: 'Test-password-123',
    role: 'ADMIN',
  });

  expect(response.status).toBe(201);
  expect(response.body.user).toMatchObject({ school_id: schoolId, role: 'PLAYER' });
  expect(response.body.user.password_hash).toBeUndefined();
});

test('rejects invalid registration data with a validation error code', async () => {
  const response = await request(app).post('/api/v1/auth/register').send({
    school_id: 'invalid',
    full_name: 'Test',
    email: 'not-an-email',
    password: 'short',
  });

  expect(response.status).toBe(400);
  expect(response.body.error.code).toBe('VALIDATION_FAILED');
});

test('returns the same unauthorized code for an unknown account login', async () => {
  const response = await request(app).post('/api/v1/auth/login').send({
    school_id: uniqueSchoolId(),
    password: 'wrong-password',
  });

  expect(response.status).toBe(401);
  expect(response.body.error.code).toBe('INVALID_CREDENTIALS');
});

test('requires authentication to read the current account', async () => {
  const response = await request(app).get('/api/v1/auth/me');

  expect(response.status).toBe(401);
  expect(response.body.error.code).toBe('AUTH_REQUIRED');
});

test('returns the authenticated account without exposing a password hash', async () => {
  const response = await request(app).get('/api/v1/auth/me')
    .set('Authorization', await bearer('24179723'));

  expect(response.status).toBe(200);
  expect(response.body.user).toMatchObject({ school_id: '24179723', role: 'PLAYER' });
  expect(response.body.user.password_hash).toBeUndefined();
});
