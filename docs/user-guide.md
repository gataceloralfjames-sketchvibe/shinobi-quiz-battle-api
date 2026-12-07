# User guide: Shinobi Quiz Battle API

This guide covers the API flows by role. Production base URL: `https://shinobi-quiz-battle-api-gataceloralfjames.onrender.com/api/v1`. Local base URL: `http://localhost:3001/api/v1`. Explore requests and response schemas in the [Swagger UI](https://shinobi-quiz-battle-api-gataceloralfjames.onrender.com/api/v1/docs/).

Protected account requests must include `Authorization: Bearer <token>` from login. The API returns errors as `{ "error": { "code": "...", "message": "...", "details": [...] } }`; `details` may be absent.

## Players

1. **Register.** Send `POST /auth/register` with `school_id`, `full_name`, `email`, and `password`. A successful registration returns 201 and a `PLAYER` account. The server ignores a submitted `role`. Invalid fields return 400 `VALIDATION_FAILED`; duplicate school IDs or emails return 409 `SCHOOL_ID_TAKEN` or `EMAIL_TAKEN`.
2. **Log in.** Send `POST /auth/login` with `school_id` and `password`, then retain the returned token and send it as a Bearer token. `GET /auth/me` confirms the signed-in account. Bad credentials return 401 `INVALID_CREDENTIALS`; missing, expired, or invalid tokens return 401 `AUTH_REQUIRED`.
3. **Join a game.** Send `POST /sessions/{code}/players` with a 2-30 character `nickname` and optional `avatar`. A new seat returns 201; the same account rejoining returns 200 with `rejoined: true` and keeps its existing seat. A malformed code or body returns 400 `VALIDATION_FAILED`; a missing session returns 404 `SESSION_NOT_FOUND`; a started or closed game returns 409 `SESSION_NOT_JOINABLE` or `SESSION_ENDED`; a nickname already used in that game returns 409 `NICKNAME_TAKEN`.
4. **Answer questions.** Read `GET /sessions/{code}/question` for the current prompt and choice text. The response deliberately omits `isCorrect`. Submit `POST /sessions/{code}/answers` with exactly `question_id` and zero-based `choice_id`. Correct answers earn `floor(100 * max(0, 1 - elapsedMs / (timeLimitSeconds * 1000)))` Chakra; incorrect answers and answers at or after the deadline earn zero base points. A correct answer opens a five-second reward round: claim one returned object with `POST /sessions/{code}/reward-rounds/{rewardRoundId}/claim` and body `{ "object_id": 1 }`. Balloon adds 10 Chakra, Chest adds 25, Bomb removes 10; a claim outside the window changes Chakra by zero.
   - Question reads can return 401 `AUTH_REQUIRED`, 403 `FORBIDDEN`, 404 `SESSION_NOT_FOUND`, or 409 `SESSION_NOT_RUNNING` / `NO_CURRENT_QUESTION`.
   - Answer submissions can return 400 `VALIDATION_FAILED` / `INVALID_CHOICE`, 401 `AUTH_REQUIRED`, 403 `FORBIDDEN` when not seated, 404 `SESSION_NOT_FOUND`, or 409 `SESSION_NOT_RUNNING`, `NOT_CURRENT_QUESTION`, `QUESTION_NOT_STARTED`, or `DUPLICATE_ANSWER`.
   - Reward claims can return 400 `VALIDATION_FAILED` / `INVALID_REWARD_OBJECT`, 401 `AUTH_REQUIRED`, 403 `FORBIDDEN`, 404 `SESSION_NOT_FOUND` / `REWARD_ROUND_NOT_FOUND`, or 409 `REWARD_ALREADY_CLAIMED`.
5. **Check scores.** `GET /sessions/{code}/leaderboard?limit=10` returns players ordered by Chakra, with competition ranks (for example `1, 2, 2, 4`) and Ninja Ranks: Kage, Jonin, Chunin, then Genin. The host or a seated player may view the leaderboard. Invalid limits return 400 `VALIDATION_FAILED`.

A player completed a game by answering every question in that session's set, whether those answers were right or wrong. A player who leaves or misses any question is incomplete.

## Hosts

1. **Prepare content.** Use `POST /question-sets` to create a set, then `POST /question-sets/{id}/questions` to add questions. Each question needs 2-6 choices with exactly one `isCorrect: true`; the server assigns its position. Manage content with `GET`, `PATCH`, and `DELETE /question-sets/{id}` and the nested question routes. Upload an optional PNG or JPEG cover, up to 1 MB, using `PUT /question-sets/{id}/cover` and multipart field `cover`. These routes require a HOST token. Common errors are 400 `VALIDATION_FAILED`, 401 `AUTH_REQUIRED`, 403 `FORBIDDEN`, 404 `QUESTION_SET_NOT_FOUND` / `QUESTION_NOT_FOUND`, and 409 `QUESTION_SET_FROZEN` after a game has used the set.
2. **Create and start.** Send `POST /sessions` with your `questionSetId` and optional session `timeLimit`, then share the returned six-character `joinCode`. Use `PATCH /sessions/{code}` with `{ "status": "RUNNING" }` to start. Starting sets the current question to position 1 and records its start time. Invalid transitions return 409 `INVALID_STATUS_CHANGE`; unknown sessions return 404 `SESSION_NOT_FOUND`.
3. **Run and close.** Read the lobby with `GET /sessions/{code}` and `GET /sessions/{code}/players`. Advance using `PATCH /sessions/{code}` with the immediately next `current_position`; skipped or repeated positions return 409 `NOT_NEXT_QUESTION`, and advancing after the last question returns `NO_MORE_QUESTIONS`. Close with `{ "status": "CLOSED" }`. A closed game cannot be reopened.

Hosts can also read the current question and leaderboard for their own session. Other hosts cannot access another host's question set or session.

## Admins

The initial production administrator is created at deployment only when `ADMIN_SCHOOL_ID` and `ADMIN_PASSWORD` are configured in Render. The server does not install demo seed accounts. Use `GET /users` to search or paginate accounts and `PATCH /users/{id}/role` with `{ "role": "PLAYER" }`, `"HOST"`, or `"ADMIN"` to change a role. Both routes require an ADMIN token. Errors include 400 `VALIDATION_FAILED`, 401 `AUTH_REQUIRED`, 403 `FORBIDDEN`, 404 `USER_NOT_FOUND`, and 409 `CANNOT_CHANGE_OWN_ROLE`.

## The Library Game Hub

The Hub can call `GET /health` and `GET /game-info` without a user token. Health returns the database state; a database outage returns 503. To retrieve finished games, call `GET /results` with `X-Hub-Key: <configured Hub key>`. Add `?since=<ISO-8601 timestamp>` to return only games ended after that time. A missing or wrong key returns 401 `HUB_KEY_REQUIRED`; an invalid timestamp returns 400 `INVALID_SINCE`.

Each result includes session code, start/end timestamps, player school ID, nickname, Chakra score, and `completed`. Completed players receive tie-aware competition ranks; the podium lists only completed players with ranks 1-3. Incorrect answers count toward completion; unanswered questions do not.

## When something goes wrong

| HTTP status | Typical codes | What to check |
|---|---|---|
| 400 | `VALIDATION_FAILED`, `INVALID_JSON`, `INVALID_CHOICE`, `INVALID_REWARD_OBJECT`, `INVALID_SINCE` | Check required fields, types, choice indexes, and timestamps. |
| 401 | `AUTH_REQUIRED`, `INVALID_CREDENTIALS`, `HUB_KEY_REQUIRED` | Log in again with the correct account, or have the Hub send its configured key. |
| 403 | `FORBIDDEN` | Confirm the caller has the required role and owns or is seated in this resource. |
| 404 | `NOT_FOUND`, `SESSION_NOT_FOUND`, `QUESTION_SET_NOT_FOUND`, `QUESTION_NOT_FOUND`, `USER_NOT_FOUND` | Check the URL, join code, and resource ID. |
| 409 | `DUPLICATE_ANSWER`, `NOT_CURRENT_QUESTION`, `NOT_NEXT_QUESTION`, `NO_MORE_QUESTIONS`, `SESSION_NOT_JOINABLE`, `QUESTION_SET_FROZEN` | The request conflicts with current game state or an existing unique record. Refresh the session state before retrying. |
| 500 | `INTERNAL_ERROR` | The server logged the underlying failure; retry later and report the time and request path to the maintainer. |
