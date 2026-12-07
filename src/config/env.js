// Loads .env once and fails fast when a required key is missing.
require('dotenv').config({ quiet: true });

const databaseUrl = process.env.DATABASE_URL;
const nodeEnv = process.env.NODE_ENV || 'development';
const databaseName = process.env.DB_NAME;
const databaseKeys = ['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD'];
const REQUIRED = [
  ...(databaseUrl ? [] : databaseKeys),
  'HUB_API_KEY',
  'JWT_SECRET',
  'CORS_ORIGINS',
];
const missing = REQUIRED.filter((key) => !process.env[key]);

if (missing.length > 0) {
  throw new Error(
    `Missing required .env keys: ${missing.join(', ')}. ` +
      'Copy .env.example to .env and fill in your own values.'
  );
}

const corsOrigins = process.env.CORS_ORIGINS
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

if (corsOrigins.length === 0) {
  throw new Error('CORS_ORIGINS must contain at least one allowed origin.');
}

module.exports = {
  nodeEnv,
  port: Number(process.env.PORT) || 3001,
  hubApiKey: process.env.HUB_API_KEY,
  corsOrigins,
  bcryptRounds: 10,
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || '1h',
  },
  db: {
    url: databaseUrl,
    ssl: String(process.env.DB_SSL).toLowerCase() === 'true',
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    name: nodeEnv === 'test' && databaseName ? `${databaseName}_test` : databaseName,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
  },
};
