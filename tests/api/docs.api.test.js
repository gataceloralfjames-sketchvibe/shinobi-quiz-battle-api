const { app, request } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

afterAll(() => sequelize.close());

test('serves the OpenAPI 3 document with every route operation', async () => {
  const response = await request(app).get('/api/v1/openapi.json');

  expect(response.status).toBe(200);
  expect(response.body.openapi).toBe('3.0.3');
  expect(response.body.info.title).toBe('Shinobi Quiz Battle API');
  expect(response.body.components.securitySchemes).toHaveProperty('bearerAuth');
  expect(response.body.components.securitySchemes).toHaveProperty('hubKey');
  expect(response.body.paths['/auth/login'].post.requestBody.content['application/json'].example)
    .toMatchObject({ school_id: '24179712', password: 'Ninja-Quiz-2026!' });

  const operations = Object.entries(response.body.paths).flatMap(([path, methods]) =>
    Object.entries(methods).map(([method, operation]) => ({ path, method, operation })),
  );
  const expectedOperations = [
    'get /openapi.json',
    'get /docs/',
    'get /health',
    'get /game-info',
    'get /results',
    'post /sessions',
    'get /sessions/{code}',
    'patch /sessions/{code}',
    'get /sessions/{code}/players',
    'post /sessions/{code}/players',
    'get /sessions/{code}/question',
    'post /sessions/{code}/answers',
    'post /sessions/{code}/reward-rounds/{rewardRoundId}/claim',
    'get /sessions/{code}/leaderboard',
    'post /auth/register',
    'post /auth/login',
    'get /auth/me',
    'get /users',
    'patch /users/{id}/role',
    'get /question-sets',
    'post /question-sets',
    'get /question-sets/{id}',
    'patch /question-sets/{id}',
    'delete /question-sets/{id}',
    'get /question-sets/{id}/questions',
    'post /question-sets/{id}/questions',
    'patch /question-sets/{id}/questions/{questionId}',
    'delete /question-sets/{id}/questions/{questionId}',
    'put /question-sets/{id}/cover',
  ];
  const actualOperations = operations.map(({ path, method }) => `${method} ${path}`).sort();
  expect(actualOperations).toEqual(expectedOperations.sort());

  for (const { path, method, operation } of operations) {
    expect(operation.summary).toBeTruthy();
    expect(Object.keys(operation.responses || {}).length).toBeGreaterThan(0);
    for (const responseDefinition of Object.values(operation.responses)) {
      expect(responseDefinition.description || responseDefinition.$ref).toBeTruthy();
    }

    const pathParameters = [...path.matchAll(/\{([^}]+)\}/g)].map((match) => match[1]).sort();
    const documentedPathParameters = (operation.parameters || [])
      .filter((parameter) => parameter.in === 'path')
      .map((parameter) => parameter.name)
      .sort();
    expect(documentedPathParameters).toEqual(pathParameters);

    if (operation.requestBody) {
      const hasExample = Object.values(operation.requestBody.content || {}).some((mediaType) =>
        mediaType.example !== undefined ||
        mediaType.examples !== undefined ||
        mediaType.schema?.example !== undefined,
      );
      expect({ path, method, hasExample }).toMatchObject({ hasExample: true });
    }
  }
});

test('serves the interactive Swagger UI', async () => {
  const response = await request(app).get('/api/v1/docs/');

  expect(response.status).toBe(200);
  expect(response.headers['content-type']).toContain('text/html');
  expect(response.text).toContain('swagger-ui');
});
