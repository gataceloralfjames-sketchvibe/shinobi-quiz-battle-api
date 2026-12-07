# Changelog

All notable changes, newest first.

## [1.0.0] (Weeks 15 to 16) - Portfolio and final release

- Added the technical specification, data dictionary, generated API reference, user guide, SE2 handoff, and six diagrams.
- Added portfolio links and documentation-generation instructions to the README.
- Verified 56 Jest tests, 85.4% line coverage, and an 82-request Postman collection.

## [0.4.0] (Week 14) - API documentation and deployment

- Published the OpenAPI 3 contract and Swagger UI, with tests for the documented operations.
- Added Render deployment instructions and production startup configuration.

## [0.3.0] (Week 13) - Tests and server preparation

- Added unit and HTTP tests using an isolated test database.
- Configured CORS allowlisting, Helmet security headers, and production database connection settings.
- Added a production startup command that migrates the database and creates the configured administrator without running demo seeders.

## [0.2.0] (Week 12) - Gameplay

- Added session creation, player joining and rejoining, question progression, and current-question responses.
- Added server-side Chakra scoring, reward rounds, leaderboards, and Hub results.
- Enforced one answer per player per question.

## [0.1.0] (Weeks 10 to 11) - Foundation

- Added account registration and login with hashed passwords, signed tokens, and role-based access.
- Added administrator account management and host-owned question sets with multiple-choice questions.
- Added database migrations, validation, and cover-image uploads.
