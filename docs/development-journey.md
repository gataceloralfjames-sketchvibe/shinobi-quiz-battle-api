# Development journey: Shinobi Quiz Battle API

Developer: Ralf James Gatacelo · BSCS 3-1 · Group 2

This evidence-based milestone log summarizes the repository history and current implementation. Time estimates and personal recollections are not inferred where they were not recorded.

## M1 · Accounts, passwords, and tokens

- **Built:** User records, registration, bcrypt password hashing, login tokens, authenticated routes, and account role management.
- **Evidence:** `88f4255` (`feat(auth)`), `8981ed6` (`feat(db)`), `b24eab0` (`refactor(api)`).
- **Design change:** Account roles are assigned by the server; registration cannot create an administrator.

## M2 · The question bank

- **Built:** Host-owned question sets, multiple-choice questions, validation, ordered questions, and cover upload routes.
- **Evidence:** `75e12bf` (`feat(db)`), `32cf688` (`feat(models)`), `09123c5` (`feat(question)`), `1055500` (`feat(question-set)`).
- **Design change:** The server assigns question position and freezes a set after it has been used by a game.

## M3 · Gameplay

- **Built:** Session lifecycle, player seats and rejoin behavior, current-question reads, answer submission, Chakra scoring, reward rounds, leaderboards, and completed-game results.
- **Evidence:** `0db4d54` (`feat(sessions)`), `d968794` (`feat(gameplay)`).
- **Design change:** The server measures answer time and owns scoring and rewards; a database uniqueness rule prevents duplicate answers.

## M4 · Automated tests and server preparation

- **Built:** Unit and HTTP tests, isolated test-database configuration, CORS allowlisting, security headers, Render settings, and production startup commands.
- **Evidence:** `cb54797` (`test(api)`), `087bdec` (`chore(deploy)`).
- **Design change:** Production startup migrates and creates the configured administrator but does not run demo seeders.

## M5 · API documentation and deployment

- **Built:** OpenAPI 3 contract, public Swagger UI routes, API documentation tests, and live deployment instructions.
- **Evidence:** `0a44543` (`docs(api)`), `5035c2e` (`docs(deploy)`).
- **Design change:** The OpenAPI YAML is the source for Swagger UI and the generated Markdown API reference.

## M6 · The SE1 portfolio and release

- **Built:** Technical specification, database dictionary, generated API reference, role-based user guide, SE2 handoff, six code-aligned diagrams, and this changelog.
- **Evidence:** `docs/technical-spec.md`, `docs/data-dictionary.md`, `docs/api-reference.md`, `docs/user-guide.md`, and `docs/se2-handoff.md`.
- **Release:** `1.0.0`, matching `package.json`.

## M7 · Test report

- **Jest:** 56 tests in 15 suites; the most recent coverage check reported 85.4% line coverage.
- **Postman:** 82 requests and 102 assertions; the most recent fresh-database run reported zero failures.
- **Course checker:** Migrations, API behavior, CORS, tests, and OpenAPI requirements passed. The Render health check did not respond within the checker timeout, so the deployed service still needs an operational check.
