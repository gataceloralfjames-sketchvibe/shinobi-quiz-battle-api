const databaseConfig = require('../../src/config/database');

test('uses exactly one _test suffix for the test database name', () => {
  expect(databaseConfig.test.database).toBe(`${process.env.DB_NAME}_test`);
});
