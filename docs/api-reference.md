# API reference: Shinobi Quiz Battle API 1.0.0

Generated from `src/docs/openapi.yaml` by `npm run docs:api`. Base URL: `/api/v1`. Try every endpoint in Swagger UI at `/api/v1/docs/`.

Every error answers `{ "error": { "code": "...", "message": "..." } }`. "Login" means the header `Authorization: Bearer <token>`.

## Documentation

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/openapi.json` | Download this OpenAPI 3 specification | nothing | 200 |
| GET | `/docs/` | Open the interactive Swagger UI | nothing | 200 |

## Hub Contract

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/health` | Is the API up, and can it reach the database? | nothing | 200, 503 |
| GET | `/game-info` | What the Hub shows about this game | nothing | 200 |
| GET | `/results` | Finished games, every player, and the podium (rule 7) | X-Hub-Key | 200, 400, 401 |

## Gameplay

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| POST | `/sessions` | Create a waiting game session from the host's question set | login | 201, 400, 401, 403, 404, 409 |
| GET | `/sessions/{code}` | Read a session by its six-character join code | login | 200, 400, 401, 403, 404 |
| PATCH | `/sessions/{code}` | Start or close a game, or advance exactly one question | login | 200, 400, 401, 403, 404, 409 |
| GET | `/sessions/{code}/players` | List the players seated in a session | login | 200, 400, 401, 403, 404 |
| POST | `/sessions/{code}/players` | Join a waiting game or rejoin an existing seat | login | 200, 201, 400, 401, 403, 404, 409 |
| GET | `/sessions/{code}/question` | Get the current question without its answer key | login | 200, 400, 401, 403, 404, 409 |
| POST | `/sessions/{code}/answers` | Submit one answer for the current question | login | 201, 400, 401, 403, 404, 409 |
| POST | `/sessions/{code}/reward-rounds/{rewardRoundId}/claim` | Claim an object during a reward window | login | 200, 400, 401, 403, 404, 409 |
| GET | `/sessions/{code}/leaderboard` | List players by Chakra with tie-aware ranks | login | 200, 400, 401, 403, 404 |

## Accounts

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| POST | `/auth/register` | Create a PLAYER account | nothing | 201, 400, 409 |
| POST | `/auth/login` | School ID and password in, a token out | nothing | 200, 400, 401 |
| GET | `/auth/me` | The account of the token | login | 200, 401 |
| GET | `/users` | List all accounts (ADMIN only) | login | 200, 400, 401, 403 |
| PATCH | `/users/{id}/role` | Change an account role (ADMIN only) | login | 200, 400, 401, 403, 404, 409 |

## Question bank

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/question-sets` | List the host's question sets with pagination and search | login | 200, 400, 401, 403 |
| POST | `/question-sets` | Create a question set for the signed-in host | login | 201, 400, 401, 403 |
| GET | `/question-sets/{id}` | Read one question set, optionally with its questions | login | 200, 400, 401, 403, 404 |
| PATCH | `/question-sets/{id}` | Update an unused question set | login | 200, 400, 401, 403, 404, 409 |
| DELETE | `/question-sets/{id}` | Delete an unused question set | login | 204, 400, 401, 403, 404, 409 |
| GET | `/question-sets/{id}/questions` | List questions in a set with pagination and search | login | 200, 400, 401, 403, 404 |
| POST | `/question-sets/{id}/questions` | Add a question and its choices to an unused set | login | 201, 400, 401, 403, 404, 409 |
| PATCH | `/question-sets/{id}/questions/{questionId}` | Update a question in an unused set | login | 200, 400, 401, 403, 404, 409 |
| DELETE | `/question-sets/{id}/questions/{questionId}` | Delete a question from an unused set | login | 204, 400, 401, 403, 404, 409 |
| PUT | `/question-sets/{id}/cover` | Upload a PNG or JPEG cover for an unused set | login | 200, 400, 401, 403, 404, 409, 413 |

