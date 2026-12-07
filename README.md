# shinobi-quiz-battle API

[![CS 313 check](https://github.com/gataceloralfjames-sketchvibe/shinobi-quiz-battle-api/actions/workflows/check.yml/badge.svg)](https://github.com/gataceloralfjames-sketchvibe/shinobi-quiz-battle-api/actions/workflows/check.yml)

Live API: https://shinobi-quiz-battle-api-gataceloralfjames.onrender.com

[Swagger UI](https://shinobi-quiz-battle-api-gataceloralfjames.onrender.com/api/v1/docs/)

Backend API for **shinobi-quiz-battle**, a tournament game for the SorSU Bulan Campus library.
CS 313 Software Engineering 1, A.Y. 2026-2027.

- Developer: Ralf James Gatacelo (gataceloralfjames-sketchvibe), BSCS 3-1
 - Group and game concept: Shinobi Quiz Battle

This is my own build of my group's game concept. Every commit in this repository was made by me, with Git, on my own computer or in my own Codespace.

## Tech stack

| Layer | Tool |
|---|---|
| Runtime | Node.js 22 LTS or newer |
| Web framework | Express 5 |
| Database | PostgreSQL 16 or newer |
| ORM and migrations | Sequelize 6 with sequelize-cli |

## Setup

```
git clone https://github.com/gataceloralfjames-sketchvibe/shinobi-quiz-battle-api.git
cd shinobi-quiz-battle-api
npm install
```

Copy `.env.example` to `.env`, then put your own PostgreSQL password in `DB_PASSWORD`.

```
npm run db:create     (first time only)
npm run db:migrate
npm run db:seed
npm run db:check
npm run dev
```

## Environment variables

| Key | Example | Purpose |
|---|---|---|
| NODE_ENV | development | Which config block to use |
| PORT | 3001 | Port the API listens on (the library assigns the final port at deployment) |
| DB_HOST | 127.0.0.1 | PostgreSQL host |
| DB_PORT | 5432 | PostgreSQL port |
| DB_NAME | your_game_slug | Database name: your game slug, with underscores |
| DB_USER | postgres | Database user |
| DB_PASSWORD | (your own) | Database password. Never commit this. |
| DATABASE_URL | (hosted URL) | Optional PostgreSQL connection string; when set, the five `DB_*` connection fields are not required. |
| DB_SSL | false | Set to `true` to require TLS for PostgreSQL connections. |
| HUB_API_KEY | dev-hub-key | Key the Library Game Hub sends to read results. The library gives the real one at deployment. |
| JWT_SECRET | (64 random characters) | Signs login tokens. Keep this secret and never commit it. |
| JWT_EXPIRES_IN | 1h | Login-token lifetime. |
| CORS_ORIGINS | http://localhost:5173 | Comma-separated list of exact browser origins allowed by CORS. Requests without an Origin header are still accepted. |

## How to run the tests

Run `npm test` for unit and HTTP tests, or `npm run test:coverage` to produce line coverage in the terminal and `coverage/`. Jest runs in-band and collects coverage from `src/**/*.js`, excluding `src/server.js`. The global setup creates and rebuilds the isolated `<DB_NAME>_test` database before each run; it uses the `_test` database derived from `DATABASE_URL` when that setting is used. It never uses the development database. The HTTP tests run through Express with Supertest and verify that configured CORS origins are allowed while unlisted origins receive no CORS permission.

The test suite follows a test pyramid: keep most rules in fast unit tests, use HTTP tests for module behavior across middleware/controllers/services/repositories, and reserve full Postman runs for a small number of end-to-end flows.

## Project portfolio

- [Technical specification](docs/technical-spec.md)
- [Data dictionary](docs/data-dictionary.md)
- [Generated API reference](docs/api-reference.md)
- [User guide](docs/user-guide.md)
- [SE2 frontend handoff](docs/se2-handoff.md)
- [Development journey](docs/development-journey.md)
- [Diagrams](docs/diagrams/)
- [Changelog](CHANGELOG.md)

Regenerate the database-backed dictionary after migrations with `npm run docs:dictionary`; its hand-written column descriptions are preserved. Regenerate the API reference from `src/docs/openapi.yaml` with `npm run docs:api`.

## Deploying to Render

1. Push the repository to GitHub, then in Render choose **New > Blueprint** and select this repository. Render reads `render.yaml`.
2. Provide `HUB_API_KEY`, `CORS_ORIGINS`, `ADMIN_SCHOOL_ID`, and `ADMIN_PASSWORD` when prompted. Keep these values in Render; they are not stored in `render.yaml`.
3. Deploy the Blueprint. It installs dependencies, runs database migrations, creates the initial admin when its credentials are configured, and starts the API.
4. Verify the deployment at `https://shinobi-quiz-battle-api-gataceloralfjames.onrender.com/api/v1/health` and open the [Swagger UI](https://shinobi-quiz-battle-api-gataceloralfjames.onrender.com/api/v1/docs/).

The Blueprint uses `DATABASE_URL`; the five `DB_*` connection fields are not needed when that URL is present. If the PostgreSQL provider requires TLS, set `DB_SSL=true`. Render starts the service with `npm run start:render`. It does not run seeders, so demo accounts and passwords are never installed on the server. On the free plan, the web service may sleep after inactivity and the PostgreSQL database expires after 30 days.

## Endpoints (Hub Contract v1.2)

Base URL: `http://localhost:3001/api/v1`

Interactive API reference: `http://localhost:3001/api/v1/docs/`
OpenAPI 3 document: `http://localhost:3001/api/v1/openapi.json`

| Method | Path | Purpose | Success |
|---|---|---|---|
| GET | /health | Is the API up and can it reach the database? | 200 (503 when the database is down) |
| GET | /game-info | Slug, name, group, developer, description, player limits, version | 200 |
| GET | /results | Finished games, every player, and the top 3. Needs the `X-Hub-Key` header. Optional `?since=` | 200 (401 without the key) |

## What "completed" means in my game

A player is considered to have completed a game when they have answered all the questions in the game session, regardless of whether their answers are correct or incorrect. Players who leave the game or do not answer all the questions are considered incomplete.


 ## Tables

- users
- QuestionSet
- GameSession
- Player
- Question
- Answer
- RewardRound
- RewardObject

## Database scripts

| Command | What it does |
|---|---|
| npm run db:migrate | Runs migrations that have not run yet |
| npm run db:migrate:status | Lists every migration as up or down |
| npm run db:seed | Loads the seed data |
| npm run db:check | Counts the rows in every table |
| npm run db:reset | Empties the database, rebuilds every table and reloads the seed data |
| npm run check | Runs the same automatic check that GitHub runs after every push |

## Question Sets API (Module 1)

Base URL: `http://localhost:3001/api/v1`

Sign in at `/auth/login` and send `Authorization: Bearer <token>` on account-protected requests. Only accounts with the role `HOST` may use these endpoints.

| Method | Path | Body | Success | Errors |
|---|---|---|---|---|
| POST | `/question-sets` | `{ "title": "...", "subject": "..." }` | 201 and the new set | 400, 401, 403 |
| GET | `/question-sets` | none; optional `page`, `limit`, `sort`, `order`, `q` | 200 `{ "data": [...], "meta": { ... } }` | 400, 401, 403 |
| GET | `/question-sets/:id` | none; optional `?include=questions` | 200 and one set | 400, 401, 403, 404 |
| PATCH | `/question-sets/:id` | `{ "title": "..." }` and/or `{ "subject": "..." }` | 200 and the changed set | 400, 401, 403, 404, 409 |
| DELETE | `/question-sets/:id` | none | 204 and an empty body | 400, 401, 403, 404, 409 |
| GET/POST | `/question-sets/:id/questions` | list filters / question text and choices | 200 paged list / 201 question | 400, 401, 403, 404, 409 |
| PATCH/DELETE | `/question-sets/:id/questions/:questionId` | question changes / none | 200 changed question / 204 | 400, 401, 403, 404, 409 |
| PUT | `/question-sets/:id/cover` | multipart form field `cover` | 200 and the set with its `coverUrl` | 400, 401, 403, 404, 409, 413 |

A question set looks like this:

```json
{ "id": 1, "title": "Shinobi Basics", "subject": "General Knowledge", "hostId": 1, "coverUrl": null }
```

Rules:
- `title` is required, 3 to 100 characters.
- `subject` is required, 1 to 100 characters.
- The owner (`hostId`) is always the caller. A client cannot choose it.
- Only the owner can read, change or delete a set.
- List pagination defaults to page 1 and 10 rows; `limit` is capped at 50. Sort columns are allow-listed, and `q` searches title and subject.
- Questions are stored with their choices; exactly one choice must have `isCorrect: true`. Their positions are assigned by the server.
- Once any game uses a set, its metadata, questions, and cover cannot be changed or deleted (409 `QUESTION_SET_FROZEN`).
- Covers accept one PNG or JPEG up to 1 MB. The server chooses the stored file name; the public URL is returned as `coverUrl`.

Create a question with:

```json
{
  "text": "Which village is Naruto from?",
  "choices": [
    { "text": "Hidden Leaf", "isCorrect": true },
    { "text": "Hidden Sand", "isCorrect": false }
  ],
  "timeLimit": 20
}
```

 
### Demo accounts

These local demo accounts all use the password `Ninja-Quiz-2026!`. The demo password seeder only fills accounts whose `password_hash` is null.

| Name | School ID | Role |
|---|---|---|
| Kakashi Hatake | `24179712` | HOST (owns the seeded set "Shinobi Basics") |
| Tsunade Senju | `24179333` | HOST |
| Hinata Hyuga | `24179723` | PLAYER |
| Naruto Uzumaki | `24179795` | PLAYER |
| Demo Administrator | `2099-9900` | ADMIN (local demo/testing only) |

## Accounts and administration

| Method | Path | Purpose | Success |
|---|---|---|---|
| POST | `/auth/register` | Register a PLAYER account | 201 `{ "user": { ... } }` |
| POST | `/auth/login` | Exchange a school ID and password for a Bearer token | 200 `{ "token", "token_type", "expires_in", "user" }` |
| GET | `/auth/me` | Read the account associated with the Bearer token | 200 `{ "user": { ... } }` |
| GET | `/users` | List accounts (ADMIN only; supports `page`, `limit`, `sort`, `order`, `q`) | 200 `{ "data": [...], "meta": { ... } }` |
| PATCH | `/users/:id/role` | Change an account role (ADMIN only) | 200 `{ "user": { ... } }` |

Registration accepts roles only from the server: a submitted `role` field is ignored and every new account is a `PLAYER`. The login response and account JSON never include password hashes. An admin cannot change their own role (409).


## Sessions and Players API (Module 2)

Base URL: `http://localhost:3001/api/v1`

Every request that needs an account sends an `Authorization: Bearer <token>` header, like Module 1. The join code is six characters, made by the server. A played game is never deleted: it becomes `CLOSED`.

| Method | Path | Who may call it | What it does | Success | Errors |
|---|---|---|---|---|---|
| POST | `/sessions` | A host | Starts a game from one of the host's question sets | 201 | 400, 401, 403, 404 |
| GET | `/sessions/:code` | Host or seated player | Reads one game by its join code | 200 | 400, 401, 403, 404 |
| PATCH | `/sessions/:code` | The host of that game | Changes the status (`RUNNING` or `CLOSED`), if the change is allowed | 200 | 400, 401, 403, 404, 409 |
| POST | `/sessions/:code/players` | PLAYER account | Joins the game, or rejoins it | 201 (new seat), 200 (rejoin) | 400, 401, 403, 404, 409 |
| GET | `/sessions/:code/players` | Host or seated player | Lists paged nicknames and scores (`page`, `limit`, `sort`, `order`, `q`) | 200 `{ "data": [...], "meta": { ... } }` | 400, 401, 403, 404 |
| GET | `/sessions/:code/question` | Host or seated player | Reads the current question and choice text, without answer keys | 200 | 401, 403, 404, 409 |
| POST | `/sessions/:code/answers` | Signed-in account | Submits `{ "question_id": 1, "choice_id": 0 }` for the current question | 201 | 400, 401, 403, 404, 409 |
| POST | `/sessions/:code/reward-rounds/:rewardRoundId/claim` | Seated player | Claims a server-timed Balloon, Chest, or Bomb | 200 | 400, 401, 403, 404, 409 |
| GET | `/sessions/:code/leaderboard?limit=10` | Host or seated player | Lists Chakra scores with tie-aware ranks and Ninja Ranks | 200 | 400, 401, 403, 404 |

Rules:
- A new player can join only while the game is waiting. A returning account is let back in at any time and keeps its seat.
- Status changes: `WAITING` to `RUNNING` or `CLOSED`, `RUNNING` to `CLOSED`. A `CLOSED` game cannot change again (409).
- Starting a game sets `current_position` to 1 and records `question_started_at`. The host can advance only to the immediate next question. A skipped/repeated position returns 409 `NOT_NEXT_QUESTION`; trying to advance after the last question returns 409 `NO_MORE_QUESTIONS`.
- Answer choices use zero-based `choice_id` indexes. The answer endpoint checks, in order, that the game is `RUNNING` (409), the caller is seated (403), the question is current (409), the choice belongs to the question (400), and no answer already exists (409). Each player may answer a question only once per game.
- Base Chakra for a correct answer is `floor(100 × max(0, 1 − elapsed_ms / (question.timeLimit × 1000)))`, where elapsed time starts at `question_started_at`; an incorrect answer earns 0. The answer row and the atomic Chakra increment are committed in one database transaction.
- A correct answer opens a five-second Reward Round and returns the shuffled server-generated Balloon, Chest, and Bomb object IDs. The claim endpoint accepts only an object ID belonging to that round: a Balloon adds 10 Chakra, a Chest adds 25, and a Bomb subtracts 10. The server validates the object, round, player, and deadline; a claim after five seconds changes Chakra by 0, and a round can be claimed only once.
- The leaderboard sorts by Chakra descending and uses competition ranks (for example `1, 2, 2, 4`). Rank 1 is Kage, 2 is Jonin, 3 is Chunin, and rank 4 or lower is Genin.
- A nickname is 2 to 30 characters and must be unique inside one game (409 `NICKNAME_TAKEN`).
- Deleting a question set also deletes the games and questions that belong to it.

The Library Game Hub reads finished games from `GET /results` using the `X-Hub-Key` header. Optional `?since=<date-time>` still requires that key and returns only games whose `endTime` is strictly later than the supplied instant. A player is complete when they answered every question in that session's question set at least once; correctness does not affect completion.