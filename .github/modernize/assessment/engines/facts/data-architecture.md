# Data Architecture & Persistence Layer

The application stores eight related domain tables in PostgreSQL through Sequelize 6. The same database is used by the API modules, with an isolated database name for tests.

## Database Configuration

| Service/Module | DB Type | Profile | Driver | Connection | Migration Tool |
|---|---|---|---|---|---|
| Shinobi Quiz Battle API | PostgreSQL | development | Node `pg` | Local database configuration or a PostgreSQL connection URL; optional TLS | sequelize-cli migrations; seed data is loaded manually |
| Shinobi Quiz Battle API | PostgreSQL | test | Node `pg` | Isolated database with `_test` suffix; global setup rebuilds it for tests | sequelize-cli migrations and test setup |
| Shinobi Quiz Battle API | PostgreSQL | production | Node `pg` | Render-provided connection URL; optional TLS | `start:render` applies migrations before startup; no seeders run |

The API uses a Sequelize connection pool with a maximum of ten connections. Migrations, rather than ORM auto-sync, define and evolve the schema. `DATABASE_URL` can replace separate connection settings; test setup derives a separate test URL/database.

## Data Ownership per Service

| Service | Tables Owned | ORM Framework | Caching | Notes |
|---|---|---|---|---|
| Authentication and account management | `users` | Sequelize 6 | None | Password hashes are loaded only for login; default model scope omits the hash. |
| Question bank | `QuestionSet`, `Question` | Sequelize 6 | None | Hosts own sets; ordered questions and choices belong to a set. |
| Session and gameplay | `GameSession`, `Player`, `Answer`, `RewardRound`, `RewardObject` | Sequelize 6 | None | Answer, Chakra, and optional reward writes use a transaction. |
| Hub results | Read-only joins across `GameSession`, `Player`, `Answer`, `Question`, and `users` | Sequelize query interface | None | Produces a finished-game projection; it does not own or modify those records. |

## Entity Model

<!-- mermaid-checked: every attribute is `<type> <name> [<key>] ["<description>"]` with at most one of PK/FK/UK, no \n in descriptions, no {} in descriptions, every relationship label is double-quoted -->
```mermaid
erDiagram
    User ||--o{ QuestionSet : "owns"
    User ||--o{ GameSession : "hosts"
    QuestionSet ||--o{ GameSession : "selected for"
    QuestionSet ||--o{ Question : "contains"
    GameSession ||--o{ Player : "has seats"
    User ||--o{ Player : "occupies"
    Player ||--o{ Answer : "submits"
    Question ||--o{ Answer : "receives"
    Player ||--o{ RewardRound : "earns"
    Answer o|--|o RewardRound : "can trigger"
    RewardRound ||--o{ RewardObject : "offers"
    User {
        int user_id PK
        string school_id UK
        string full_name
        string email UK
        string role
        string password_hash
    }
    QuestionSet {
        int questionSetId PK
        int hostId FK
        string title
        string subject
        string coverUrl
    }
    GameSession {
        int sessionId PK
        int hostId FK
        int questionSetId FK
        string joinCode UK
        string status
        int current_position
        timestamp question_started_at
    }
    Question {
        int questionId PK
        int questionSetId FK
        string text
        jsonb choices
        int correctIndex
        int timeLimit
        int position
    }
    Player {
        int playerId PK
        int sessionId FK "unique with user_id and nickname"
        int user_id FK "unique with sessionId"
        string nickname "unique with sessionId"
        string avatar
        int chakra
    }
    Answer {
        int answerId PK
        int playerId FK "unique with questionId"
        int questionId FK "unique with playerId"
        int selectedIndex
        boolean isCorrect
        timestamp submittedAt
    }
    RewardRound {
        int rewardRoundId PK
        int playerId FK
        int answerId FK "nullable and unique"
        int duration
        int chakraEarned
        timestamp startedAt
        timestamp claimedAt
    }
    RewardObject {
        int rewardId PK
        int rewardRoundId FK
        string objectType
        int chakraChange
    }
```

The model definitions live in `src/models/`; the eight creation and gameplay migrations are in `db/migrations/`. Foreign keys cascade on update/delete. Composite uniqueness is enforced for one seat per account per session, one nickname per session, and one answer per player per question. `RewardRound.answerId` is nullable and unique.

## Key Repository Methods

| Service | Repository | Notable Methods | Purpose |
|---|---|---|---|
| Accounts | `src/repositories/user.repository.js` | `findForLogin`, `findBySchoolId`, `findAndCountAll` | Fetches credentials, account lookup, and filtered administration lists. |
| Question bank | `src/repositories/question-set.repository.js` | `findAndCountAllByHost`, `findGameUsingSet` | Scopes lists to an owner and detects frozen sets. |
| Question bank | `src/repositories/question.repository.js` | `findAndCountAllBySet`, `maxPosition` | Lists a set's questions and assigns the next ordered position. |
| Sessions | `src/repositories/session.repository.js` | `findByJoinCode`, `startSession`, `updateCurrentPosition`, `findPlayer` | Loads a session, records state changes, and resolves a user's seat. |
| Gameplay | `src/repositories/gameplay.repository.js` | `findQuestionAt`, `findAnswer`, `incrementChakra`, `listLeaderboard` | Resolves active questions, enforces answer uniqueness, atomically updates score, and orders players. |
| Gameplay | `src/repositories/gameplay.repository.js` | `createRewardRound`, `findRewardRound`, `findRewardObject`, `updateRewardRound`, `createRewardObject` | Persists and validates round/object claim state inside transactions. |
| Hub results | `src/repositories/results.repository.js` | `findFinishedGamePlayers(since)` | Joins finished sessions, seats, accounts, questions, and answers into result rows. |
| Health | `src/repositories/health.repository.js` | `ping` | Checks whether the configured database is reachable. |

Repository modules use Sequelize models for normal reads and writes; the results repository uses a parameterized SQL query for its grouped completion projection. Gameplay service transactions are passed through to repository operations.

## Caching Strategy

There is no application cache, Redis instance, query-result cache, or second-level ORM cache. Each request reads current state from PostgreSQL; short-lived game timing and authorization state is persisted in the session and reward-round rows.

## Data Ownership Boundaries

This is one deployable application and one shared PostgreSQL database, not a set of independently deployed services. Authentication owns account changes; question-bank code owns content; gameplay owns sessions, seats, answers, and rewards. The results repository performs a read-only join across these modules' tables to provide the Hub contract. No service-to-service HTTP calls or cross-database writes exist.

### Data Classification & Sensitivity

| Entity | Sensitive Fields | Classification | Controls in Place |
|---|---|---|---|
| `users` | `school_id`, `full_name`, `email` | PII and account identifiers | User listing is ADMIN-only; authenticated user responses include account data. No application-level field encryption or masking is configured. |
| `users` | `password_hash` | Credential verifier | Bcrypt hash; excluded from the default model scope and omitted from every response. No plaintext password is stored. |
| `Player` | `nickname` | User-chosen display data; may identify a person | Scoped to game responses. No field-level encryption or masking is configured. |
| `Answer`, `RewardRound`, `RewardObject`, `QuestionSet`, `Question`, `GameSession` | Scores, choices, gameplay state, and uploaded cover URL | Game data; no PHI or PCI fields identified | Protected routes use account/role or Hub-key checks where applicable. No field-level encryption or masking is configured. |

The application does not configure database-level encryption at rest; whether the managed PostgreSQL provider encrypts storage is a provider-level setting outside this codebase.
