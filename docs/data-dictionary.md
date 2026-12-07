# Data dictionary

Generated from the database by `npm run docs:dictionary` on 2026-12-07, then described by hand.

### `Answer`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `answerId` | integer | no | auto number | PRIMARY KEY ("answerId") | Database-generated identifier for this submitted answer. |
| `playerId` | integer | no |  | FOREIGN KEY ("playerId") REFERENCES "Player"("playerId") ON UPDATE CASCADE ON DELETE CASCADE (Answer_playerId_fkey); UNIQUE ("playerId", "questionId") (uq_answer_player_question) | Player seat that submitted the answer; unique with `questionId` so a player can answer each question once. |
| `questionId` | integer | no |  | FOREIGN KEY ("questionId") REFERENCES "Question"("questionId") ON UPDATE CASCADE ON DELETE CASCADE (Answer_questionId_fkey); UNIQUE ("playerId", "questionId") (uq_answer_player_question) | Question answered; unique with `playerId` to prevent duplicate answers. |
| `selectedIndex` | integer | no |  |  | Zero-based index of the selected item in the question's choices array. |
| `isCorrect` | boolean | no |  |  | Server-calculated correctness snapshot for this answer. |
| `submittedAt` | timestamp with time zone | no |  |  | Server timestamp used to calculate elapsed answering time. |

### `GameSession`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `sessionId` | integer | no | auto number | PRIMARY KEY ("sessionId") | Database-generated identifier for the game session. |
| `hostId` | integer | no |  | FOREIGN KEY ("hostId") REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE CASCADE (GameSession_hostId_fkey) | Account that created and controls the session. |
| `questionSetId` | integer | no |  | FOREIGN KEY ("questionSetId") REFERENCES "QuestionSet"("questionSetId") ON UPDATE CASCADE ON DELETE CASCADE (GameSession_questionSetId_fkey) | Question set played in this session. |
| `joinCode` | character varying(6) | no |  | UNIQUE ("joinCode") (uq_game_session_join_code) | Unique six-character code players use to join this game. |
| `status` | character varying(20) | no |  |  | Lifecycle state: `WAITING`, `RUNNING`, or `CLOSED`. |
| `timeLimit` | integer | no |  |  | Session-level time limit in seconds; question records also store their own limits. |
| `startTime` | timestamp with time zone | yes |  |  | Timestamp when the host starts the game. |
| `endTime` | timestamp with time zone | yes |  |  | Timestamp when the host closes the game. |
| `current_position` | integer | yes |  |  | One-based position of the active question; null before the game starts. |
| `question_started_at` | timestamp with time zone | yes |  |  | Server timestamp when the active question began, used for scoring. |

### `Player`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `playerId` | integer | no | auto number | PRIMARY KEY ("playerId") | Database-generated identifier for a player's seat in a game. |
| `sessionId` | integer | no |  | FOREIGN KEY ("sessionId") REFERENCES "GameSession"("sessionId") ON UPDATE CASCADE ON DELETE CASCADE (Player_sessionId_fkey); UNIQUE ("sessionId", nickname) (uq_player_session_nickname); UNIQUE ("sessionId", user_id) (uq_player_session_user) | Game session this seat belongs to; forms the scope of the nickname and account uniqueness rules. |
| `user_id` | integer | no |  | FOREIGN KEY (user_id) REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE CASCADE (Player_user_id_fkey); UNIQUE ("sessionId", user_id) (uq_player_session_user) | Registered account occupying this seat; an account can occupy only one seat per session. |
| `nickname` | character varying(50) | no |  | UNIQUE ("sessionId", nickname) (uq_player_session_nickname) | Player-chosen display name, unique within a session. |
| `avatar` | character varying(100) | no |  |  | Avatar identifier selected for this game. |
| `chakra` | integer | no | `0` |  | Current total score for this player in this session. |

### `Question`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `questionId` | integer | no | auto number | PRIMARY KEY ("questionId") | Database-generated identifier for this question. |
| `questionSetId` | integer | no |  | FOREIGN KEY ("questionSetId") REFERENCES "QuestionSet"("questionSetId") ON UPDATE CASCADE ON DELETE CASCADE (Question_questionSetId_fkey) | Question set containing this question. |
| `text` | text | no |  |  | Prompt displayed to players. |
| `type` | character varying(30) | no |  |  | Question format; currently `multiple-choice`. |
| `correctIndex` | integer | no |  |  | Zero-based index of the correct choice, kept server-side. |
| `timeLimit` | integer | no |  |  | Allowed answer time in seconds; used by the scoring formula. |
| `choices` | jsonb | no | `'[]'` |  | JSON array of choice text and correctness flags. Public gameplay responses omit correctness flags. |
| `position` | integer | no | `0` |  | One-based order of the question within its set. |

### `QuestionSet`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `questionSetId` | integer | no | auto number | PRIMARY KEY ("questionSetId") | Database-generated identifier for the content set. |
| `hostId` | integer | no |  | FOREIGN KEY ("hostId") REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE CASCADE (QuestionSet_hostId_fkey) | Host account that owns this set. |
| `title` | character varying(100) | no |  |  | Set title shown to hosts and players. |
| `subject` | character varying(100) | no |  |  | Subject category or topic for the set. |
| `coverUrl` | character varying(255) | yes |  |  | Optional URL for the uploaded cover image. |

### `RewardObject`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `rewardId` | integer | no | auto number | PRIMARY KEY ("rewardId") | Database-generated identifier for a reward object. |
| `rewardRoundId` | integer | no |  | FOREIGN KEY ("rewardRoundId") REFERENCES "RewardRound"("rewardRoundId") ON UPDATE CASCADE ON DELETE CASCADE (RewardObject_rewardRoundId_fkey) | Reward round to which this object belongs. |
| `objectType` | character varying(20) | no |  |  | Reward type: `balloon`, `chest`, or `bomb`. |
| `chakraChange` | integer | no |  |  | Chakra adjustment: balloon +10, chest +25, bomb -10; zero if claimed after expiry. |

### `RewardRound`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `rewardRoundId` | integer | no | auto number | PRIMARY KEY ("rewardRoundId") | Database-generated identifier for a reward round. |
| `playerId` | integer | no |  | FOREIGN KEY ("playerId") REFERENCES "Player"("playerId") ON UPDATE CASCADE ON DELETE CASCADE (RewardRound_playerId_fkey) | Player eligible to claim this round's reward. |
| `duration` | integer | no |  |  | Claim window in seconds; the gameplay service sets it to five seconds. |
| `chakraEarned` | integer | no |  |  | Actual Chakra adjustment applied when the round was claimed, or zero after expiry. |
| `answerId` | integer | yes |  | FOREIGN KEY ("answerId") REFERENCES "Answer"("answerId") ON UPDATE CASCADE ON DELETE CASCADE (RewardRound_answerId_fkey); UNIQUE ("answerId") (uq_reward_round_answer) | Correct answer that triggered the round; unique so an answer creates at most one round. |
| `startedAt` | timestamp with time zone | yes |  |  | Server timestamp when the reward window opened. |
| `claimedAt` | timestamp with time zone | yes |  |  | Timestamp when the round was claimed or expired through a claim attempt. |

### `users`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `user_id` | integer | no | auto number | PRIMARY KEY (user_id) | Database-generated identifier for an account. |
| `school_id` | character varying(30) | no |  | UNIQUE (school_id) (users_school_id_key) | School-issued account identifier used at login. |
| `full_name` | character varying(100) | no |  |  | Account holder's display name. |
| `email` | character varying(100) | no |  | UNIQUE (email) (users_email_key) | Account email address, unique across users. |
| `role` | character varying(20) | no |  |  | Authorization role: `PLAYER`, `HOST`, or `ADMIN`. |
| `password_hash` | character varying(60) | yes |  |  | Nullable bcrypt password hash; never returned by API responses. |

