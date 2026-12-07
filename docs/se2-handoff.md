# SE2 handoff: Shinobi Quiz Battle frontend

## Connection

| Item | Value |
|---|---|
| Base URL (production) | `https://shinobi-quiz-battle-api-gataceloralfjames.onrender.com/api/v1` |
| Base URL (local) | `http://localhost:3001/api/v1` |
| API contract | OpenAPI 3 at [`/openapi.json`](https://shinobi-quiz-battle-api-gataceloralfjames.onrender.com/api/v1/openapi.json); interactive [Swagger UI](https://shinobi-quiz-battle-api-gataceloralfjames.onrender.com/api/v1/docs/) |
| CORS | Ask the deployment owner to add the frontend's exact origin (scheme and host, no path or trailing slash) to `CORS_ORIGINS` in Render. Multiple origins are comma-separated. A browser without an allowed origin cannot read the response; CORS is not authentication. |
| Login | `POST /auth/login` returns a Bearer JWT. Send `Authorization: Bearer <token>` on protected calls. Keep the token out of URLs and logs; clear it and return to login on 401. There is no refresh-token endpoint. |
| First request | Render's free web service may be asleep. The initial request can take about a minute; show a loading state and retry if the request times out. `GET /health` reports whether PostgreSQL is reachable. |
| Hub credentials | The browser does not need `X-Hub-Key`. Only the trusted Library Game Hub uses the secret header on `GET /results`; never put that key in frontend code. |

Use the [user guide](user-guide.md) for role flows and error handling and the [generated API reference](api-reference.md) for all operations.

## Screens and the endpoints they use

| Screen or flow | Endpoints |
|---|---|
| Registration and login | `POST /auth/register`, `POST /auth/login`, `GET /auth/me` |
| Player lobby and join | `GET /sessions/{code}`, `POST /sessions/{code}/players`, `GET /sessions/{code}/players` |
| Host question-set editor | `GET/POST /question-sets`, `GET/PATCH/DELETE /question-sets/{id}`, `GET/POST /question-sets/{id}/questions`, `PATCH/DELETE /question-sets/{id}/questions/{questionId}`, `PUT /question-sets/{id}/cover` |
| Host game setup | `POST /sessions`, `PATCH /sessions/{code}`, `GET /sessions/{code}/players` |
| Live question and answer | `GET /sessions/{code}/question`, `POST /sessions/{code}/answers`, `POST /sessions/{code}/reward-rounds/{rewardRoundId}/claim` |
| Live leaderboard and results | `GET /sessions/{code}/leaderboard?limit=10`, `GET /results` (Hub key only) |
| Admin account management | `GET /users`, `PATCH /users/{id}/role` |
| Hub status and metadata | `GET /health`, `GET /game-info`, `GET /results` with `X-Hub-Key` |

All game content and scores are server-authoritative. The public current-question response omits correctness; submit only the question ID and zero-based choice ID. A correct answer may include reward-object IDs, which are valid only for the returned reward round and its five-second window.

## Known limits and the SE2 backlog

1. **High - persistent image storage:** covers are saved on the web service filesystem and may disappear after a restart. Move uploads to persistent object storage.
2. **High - production database lifecycle:** the current free PostgreSQL plan expires after 30 days. Arrange a durable database before relying on long-term results.
3. **Medium - real-time updates:** the API does not push questions or scores over WebSockets. The frontend must refresh or poll session state, questions, players, and leaderboard.
4. **Medium - token lifecycle:** there is no refresh or revocation endpoint. Tokens expire according to `JWT_EXPIRES_IN`; the current default is one hour.
5. **Medium - request abuse controls:** add rate limiting and operational monitoring before a public launch.
6. **Low - uploads and avatars:** cover uploads accept PNG/JPEG up to 1 MB; avatars are identifiers, not uploaded profile images.

Free Render services can sleep after inactivity, so design the first-request loading state for a cold start. The PostgreSQL database and uploaded files are not a permanent archive on the current free deployment.
