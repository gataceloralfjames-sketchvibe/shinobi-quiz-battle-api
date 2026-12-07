# Technical specification: Shinobi Quiz Battle API

Version `1.0.0`, SE1 final backend build. Developer: Ralf James Gatacelo (`gataceloralfjames-sketchvibe`), BSCS 3-1. Group 2.

## 1. Purpose and scope

Shinobi Quiz Battle is a multiplayer quiz game in which hosts prepare question sets, players join with a code, and correct answers earn Chakra points and a short reward round. The Library Game Hub reads finished-game results through a key-protected endpoint. This SE1 deliverable is the Express API, PostgreSQL persistence, migrations, tests, and deployment configuration; the SE2 team will build the browser client against the documented API.

## 2. Architecture

![Application architecture](diagrams/architecture.png)

A request enters Express, passes Helmet and the CORS allowlist, and is parsed as JSON. The versioned router applies authentication, role guards, and route validation before a controller calls a service. Services own game rules and transactions; repositories perform Sequelize reads and writes. The error middleware returns a consistent JSON error response.

| Layer | Folder | Responsibility | Must not |
|---|---|---|---|
| Routes and middleware | `src/routes`, `src/middlewares` | Mount `/api/v1` endpoints; apply CORS, authentication, role and Hub-key guards | Implement game rules or SQL |
| Validators | `src/validators` | Validate and normalize route parameters, query strings, and request bodies | Read or change database state |
| Controllers | `src/controllers` | Translate HTTP input to service calls and serialize responses | Contain SQL or domain decisions |
| Services | `src/services` | Enforce ownership, state transitions, scoring, rewards, and result rules | Format HTTP responses or construct SQL |
| Repositories | `src/repositories` | Query and persist Sequelize models | Decide HTTP status codes or authorization |
| Models | `src/models` | Map the eight PostgreSQL tables and their associations | Implement request workflows |

## 3. Data

The database has eight application tables: `users`, `QuestionSet`, `GameSession`, `Player`, `Question`, `Answer`, `RewardRound`, and `RewardObject`. See the [generated data dictionary](data-dictionary.md) for every column.

![Entity relationship diagram](diagrams/erd.png)

PostgreSQL enforces primary keys, foreign keys, unique school IDs and emails, unique game join codes, one nickname and one account seat per game, one answer per player and question, and at most one reward round per answer. Foreign-key and unique-constraint violations are mapped in `src/errors/constraint-map.js` to stable conflict codes. Choice correctness, session-state transitions, and question advancement are enforced by application validation and services rather than database CHECK constraints.

## 4. Security

| Concern | Decision |
|---|---|
| Passwords | `bcryptjs` hashes passwords with cost factor 10. Password hashes are excluded from default model reads and never serialized in API responses. |
| Login and tokens | Login returns a signed HS256 JWT; the configured `JWT_SECRET` signs it and `JWT_EXPIRES_IN` defaults to one hour. JWTs are signed, not encrypted. |
| Roles | Server-assigned `PLAYER`, `HOST`, and `ADMIN` roles are checked by route guards. Registration ignores a submitted role. |
| Input | `express-validator` validates and normalizes inputs; controllers use only matched fields. Sequelize parameterizes database operations. |
| Game trust boundary | The server determines the caller's account and role, session membership, correct choice, elapsed time, score, reward window, and leaderboard. Clients cannot submit a score or reward amount. |
| Browsers (CORS) | Only exact origins in `CORS_ORIGINS` receive browser CORS permission. Requests without an `Origin` header are still accepted; CORS is not authentication. Helmet adds security headers. |
| The Hub | `GET /results` requires `X-Hub-Key`; the server compares it with `HUB_API_KEY` using a timing-safe comparison. |

## 5. Quality

The project has 56 Jest tests across 15 suites: service unit tests and Supertest HTTP tests. The latest coverage check reported 85.4% line coverage. The Postman collection contains 82 requests and ran 102 assertions with zero failures on a fresh database. The automatic checker passed its migration, API, test, CORS, and OpenAPI requirements; the live health endpoint and portfolio requirements are checked separately during deployment.

Run `npm test` for the Jest suite, `npm run test:coverage` for coverage, `npm run docs:dictionary` to refresh the database-derived dictionary while retaining descriptions, `npm run docs:api` to regenerate the endpoint reference, and `npm run check` for the course checker.

## 6. Deployment

The Render Blueprint in `render.yaml` provisions a Node web service and PostgreSQL database. The service runs `npm run start:render`, which migrates the database, creates the configured initial administrator, and starts `src/server.js`; it does not run seeders. The live API is `https://shinobi-quiz-battle-api-gataceloralfjames.onrender.com`, and the [Swagger UI](https://shinobi-quiz-battle-api-gataceloralfjames.onrender.com/api/v1/docs/) and [OpenAPI document](https://shinobi-quiz-battle-api-gataceloralfjames.onrender.com/api/v1/openapi.json) describe the public contract.

The free web service can sleep after inactivity, the free PostgreSQL database expires after 30 days, and uploaded cover images are stored on the service filesystem without a persistent disk. Configure `HUB_API_KEY`, `CORS_ORIGINS`, `ADMIN_SCHOOL_ID`, and `ADMIN_PASSWORD` in Render; keep their values out of the repository.

## 7. Decisions and their reasons

| Decision | Reason | Cost accepted | Alternative not taken |
|---|---|---|---|
| PostgreSQL with Sequelize migrations | Relational constraints fit accounts, sessions, seats, answers, and reward records; migrations make schema changes repeatable. | Local development and tests require a working PostgreSQL database. | SQLite or schema creation at application startup. |
| Store question choices as JSONB | A question's short choice list is read and written as one unit. | SQL cannot enforce exactly one correct choice inside the JSON array; service validation must do so. | A separate normalized `Choice` table. |
| Use signed, stateless JWTs | The API can authenticate requests without a server-side session store. | A token cannot be revoked immediately; access lasts until its configured expiry. | Stateful server sessions or a token-revocation store. |
| Keep a `Player` seat separate from `User` | A registered account can rejoin a game and retain its nickname and score without copying personal data into every response. | The API must maintain per-game uniqueness rules and distinguish the account from its seat. | Store game participation and score directly on `users`. |
| Calculate points and rewards on the server | Clients cannot award themselves Chakra or extend the five-second reward window. | Network delay counts against the server-measured answer time. | Accepting a client-supplied duration or score. |
| Store covers on the service filesystem | The current implementation keeps image upload infrastructure small. | Render restarts can remove uploaded files because there is no persistent disk. | External object storage such as S3 or Cloudinary. |
