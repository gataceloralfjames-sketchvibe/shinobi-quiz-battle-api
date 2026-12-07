# Architecture Diagram

Shinobi Quiz Battle is a single Node.js API with layered Express modules and one PostgreSQL database. Browser clients and the Library Game Hub call the API; the application does not make outbound service calls.

## Application Architecture

<!-- mermaid-checked: no \n, no em-dash/en-dash, no {} in labels, subgraphs are id["label"], arrows are -->|"label"|, all subgraphs closed by end, ids unique -->
```mermaid
flowchart TD
    subgraph Client["Client Layer"]
        Browser["Browser clients"]
        Hub["Library Game Hub"]
    end
    subgraph App["Application Layer - Node.js 22 and Express 5"]
        Http["Express request pipeline"]
        Security["Helmet, CORS, JSON, JWT and Hub key"]
        Routes["Routes and validators"]
        Controllers["HTTP controllers"]
        Services["Domain services"]
        Repositories["Repositories and Sequelize models"]
        Upload["Cover upload middleware"]
    end
    subgraph Data["Data Layer"]
        DB[("PostgreSQL 16")]
        Files["Service filesystem uploads"]
    end
    Browser -->|"HTTPS JSON requests"| Http
    Hub -->|"Hub key and results requests"| Http
    Http -->|"middleware checks"| Security
    Security -->|"route dispatch"| Routes
    Routes -->|"validated input"| Controllers
    Controllers -->|"domain operations"| Services
    Services -->|"queries and transactions"| Repositories
    Repositories -->|"SQL through pg driver"| DB
    Routes -->|"cover upload"| Upload
    Upload -->|"writes image file"| Files
    Controllers -->|"stores cover URL"| Services
```

### Technology Stack Summary

| Layer | Technology | Version | Purpose |
|---|---|---:|---|
| Runtime | Node.js | 22 or newer | Runs the API and scripts |
| HTTP | Express | 5 | Routing, middleware, and JSON responses |
| Input and security | express-validator, Helmet, CORS, jsonwebtoken | Current manifest versions | Request validation, headers, browser policy, and signed tokens |
| Persistence | Sequelize and sequelize-cli | 6 | ORM, transactions, and schema migrations |
| Database | PostgreSQL and `pg` | 16 or newer | Relational application data |
| API contract | OpenAPI YAML, Swagger UI | OpenAPI 3 | Interactive and generated API documentation |

### Data Storage & External Services

PostgreSQL stores accounts, question sets, game sessions, seats, questions, answers, and reward records. Cover images are written to the service filesystem and served from `/uploads`; the free Render service has no persistent disk, so these files can disappear after a restart. There is no cache, message broker, or outbound third-party integration. The Library Game Hub is an external API client, not a service called by this application.

### Key Architectural Decisions

- Routes, validation, controllers, services, repositories, and Sequelize models separate HTTP concerns from business rules and persistence.
- Game state changes and answer scoring are performed by server-side services; answer creation and Chakra increments use a single transaction.
- Render startup runs migrations and optional administrator creation, but intentionally does not run demo seeders.

## Component Relationships

<!-- mermaid-checked: no \n, no em-dash/en-dash, no {} in labels, subgraphs are id["label"], arrows are -->|"label"|, all subgraphs closed by end, ids unique -->
```mermaid
flowchart LR
    subgraph cPresentation["Presentation"]
        cRoutes["Express route modules"]
        cValidators["Request validators"]
        cControllers["Controllers"]
    end
    subgraph cBusiness["Business Logic"]
        cAuth["Account and token service"]
        cContent["Question set and question services"]
        cSession["Session and gameplay service"]
        cResults["Results and leaderboard service"]
    end
    subgraph cDataAccess["Data Access"]
        cUserRepo["User repository"]
        cContentRepo["Question set and question repositories"]
        cSessionRepo["Session and gameplay repositories"]
        cResultsRepo["Results repository"]
        cSequelize["Sequelize models and transactions"]
    end
    subgraph cInfrastructure["Infrastructure"]
        cMiddleware["CORS, Helmet, JWT and Hub key middleware"]
        cErrors["Validation and error middleware"]
        cPostgres[("PostgreSQL")]
        cUploads["Local cover uploads"]
    end
    cRoutes -->|"validates request"| cValidators
    cValidators -->|"passes matched input"| cControllers
    cControllers -->|"dispatches operation"| cAuth
    cControllers -->|"dispatches operation"| cContent
    cControllers -->|"dispatches operation"| cSession
    cControllers -->|"dispatches operation"| cResults
    cAuth -->|"account reads and writes"| cUserRepo
    cContent -->|"content reads and writes"| cContentRepo
    cSession -->|"gameplay queries"| cSessionRepo
    cResults -->|"finished game query"| cResultsRepo
    cUserRepo -->|"uses models"| cSequelize
    cContentRepo -->|"uses models"| cSequelize
    cSessionRepo -->|"uses models and transactions"| cSequelize
    cResultsRepo -->|"uses SQL query"| cSequelize
    cSequelize -->|"persists data"| cPostgres
    cMiddleware -.->|"guards requests"| cRoutes
    cErrors -.->|"handles failures"| cControllers
    cRoutes -->|"upload route"| cUploads
```

### Component Inventory

| Component | Layer | Type | Responsibility |
|---|---|---|---|
| Route modules | Presentation | Express routers | Map HTTP paths to validation, guards, and controllers |
| Validators | Presentation | express-validator rules | Validate and normalize request data |
| Controllers | Presentation | HTTP handlers | Call services and serialize public response shapes |
| Account and token service | Business Logic | Service | Register users, authenticate credentials, and issue tokens |
| Question set and question services | Business Logic | Services | Enforce ownership, content validation, and freeze rules |
| Session and gameplay service | Business Logic | Service | Enforce game state, membership, scoring, rewards, and ranks |
| Results service | Business Logic | Service | Build finished-game results and tie-aware ranks |
| Repositories | Data Access | Sequelize and SQL adapters | Read and write owned model data |
| Sequelize models and transactions | Data Access | ORM | Map tables, associations, and atomic operations |
| Middleware | Infrastructure | Express middleware | Apply CORS, headers, identity and Hub-key checks |
| Error middleware | Infrastructure | Express middleware | Return consistent validation, database, and application errors |
| PostgreSQL | Infrastructure | Relational database | Persist application records and enforce keys |
| Local cover uploads | Infrastructure | Filesystem | Store uploaded question-set cover images |
