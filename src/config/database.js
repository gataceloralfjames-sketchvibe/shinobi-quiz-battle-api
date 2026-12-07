// Database settings for BOTH the running API and sequelize-cli.
// Values come from .env - nothing secret is written in this file.
const env = require('./env');

const commonSettings = {
  dialect: 'postgres',
  logging: false,
  // Track seeders in a table, the same way migrations are tracked,
  // so running "db:seed:all" twice does not insert the data twice.
  seederStorage: 'sequelize',
  pool: { max: 10, min: 0, idle: 10000 },
  ...(env.db.ssl
    ? { dialectOptions: { ssl: { require: true, rejectUnauthorized: false } } }
    : {}),
};

function testDatabaseUrl(url) {
  const parsed = new URL(url);
  const database = decodeURIComponent(parsed.pathname.replace(/^\/+/, ''));
  if (!database) throw new Error('DATABASE_URL must include a database name.');
  parsed.pathname = `/${database}_test`;
  return parsed.toString();
}

const hasDatabaseUrl = Boolean(env.db.url);
if (hasDatabaseUrl) {
  process.env.DATABASE_URL_TEST = testDatabaseUrl(env.db.url);
}

function settings(databaseName, urlVariable) {
  return {
    ...commonSettings,
    ...(urlVariable
      ? { use_env_variable: urlVariable }
      : {
        username: env.db.user,
        password: env.db.password,
        database: databaseName,
        host: env.db.host,
        port: env.db.port,
      }),
  };
}

module.exports = {
  development: settings(env.db.name, hasDatabaseUrl ? 'DATABASE_URL' : null),
  test: settings(
    hasDatabaseUrl ? null : `${env.db.name}_test`,
    hasDatabaseUrl ? 'DATABASE_URL_TEST' : null,
  ),
  production: settings(env.db.name, hasDatabaseUrl ? 'DATABASE_URL' : null),
};
