const { app, request, bearer } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

afterAll(() => sequelize.close());

let adminToken;
let playerToken;
let adminId;

beforeAll(async () => {
  adminToken = await bearer('2099-9900');
  playerToken = await bearer('24179723');
  const response = await request(app).get('/api/v1/auth/me')
    .set('Authorization', adminToken);
  adminId = response.body.user.user_id;
});

test('lists users for an administrator', async () => {
  const response = await request(app).get('/api/v1/users').set('Authorization', adminToken);
  expect(response.status).toBe(200);
  expect(response.body.data.length).toBeGreaterThan(0);
});

test('rejects an unauthenticated user list request', async () => {
  const response = await request(app).get('/api/v1/users');
  expect(response.status).toBe(401);
  expect(response.body.error.code).toBe('AUTH_REQUIRED');
});

test('forbids a player from listing users', async () => {
  const response = await request(app).get('/api/v1/users').set('Authorization', playerToken);
  expect(response.status).toBe(403);
  expect(response.body.error.code).toBe('FORBIDDEN');
});

test('validates user list filters', async () => {
  const response = await request(app).get('/api/v1/users?page=0').set('Authorization', adminToken);
  expect(response.status).toBe(400);
  expect(response.body.error.code).toBe('VALIDATION_FAILED');
});

test('reports missing users and prevents an administrator changing their own role', async () => {
  const missing = await request(app).patch('/api/v1/users/999999999/role')
    .set('Authorization', adminToken)
    .send({ role: 'HOST' });
  expect(missing.status).toBe(404);
  expect(missing.body.error.code).toBe('USER_NOT_FOUND');

  const ownRole = await request(app).patch(`/api/v1/users/${adminId}/role`)
    .set('Authorization', adminToken)
    .send({ role: 'HOST' });
  expect(ownRole.status).toBe(409);
  expect(ownRole.body.error.code).toBe('CANNOT_CHANGE_OWN_ROLE');
});
