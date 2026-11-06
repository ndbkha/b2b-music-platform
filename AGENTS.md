# Repository Guidance

## Project

B2B Music Platform is a JavaScript monorepo with a Next.js 14 App Router frontend, an Express API, and PostgreSQL. The user-facing UI is primarily Vietnamese.

## Structure

- `frontend/app/`: App Router pages and layouts; shared UI is in `frontend/components/` and `frontend/lib/`.
- `backend/src/server.js`: Express API and PostgreSQL access.
- `db-init/`: SQL scripts mounted into PostgreSQL for initial database setup.
- `uploads/`: local uploaded media; do not commit generated or user-uploaded files.
- `docker-compose.yml`: local development services.

## Commands

- Start the full stack: `docker compose up --build` from the repository root.
- Stop the stack: `docker compose down`.
- Frontend development server: `npm run dev` from `frontend/`.
- Frontend production build: `npm run build` from `frontend/`.
- Backend development server: `npm run dev` from `backend/`.
- Backend production server: `npm start` from `backend/`.

There is no configured test script in either package. Run the relevant build or other focused checks when changing code.

## Conventions

- Follow the existing JavaScript, React, Tailwind CSS, and CommonJS styles in the touched area; avoid introducing TypeScript or new dependencies without a need.
- Keep frontend pages within the App Router structure and reuse existing components, auth, API, player, and theme utilities.
- Keep API/database behavior in the backend. Use parameterized PostgreSQL queries for values; never interpolate user input into SQL.
- Read configuration from environment variables. Do not add real credentials or rely on local development secrets in production code.
- Preserve existing route and response contracts unless the task explicitly changes them.
- Keep changes focused and do not modify generated build output, dependency directories, or uploaded media.

## Local Services

Compose configures the web app on port `3000`, the API on `8080`, and PostgreSQL on host port `5433` (container port `5432`). The backend connects to PostgreSQL using the internal Compose service name `db`.