# Social Media Analytics Dashboard

A TypeScript npm-workspaces monorepo with a React/Vite dashboard and an Express/Prisma API. Social provider payloads are normalized through platform adapters; API routes use JWT authentication and role-based authorization.

## Requirements

- Node.js 20+ and npm 10+
- PostgreSQL 14+

## Start

1. Copy `backend/.env.example` to `backend/.env` and configure `DATABASE_URL` and `JWT_SECRET`.
2. Copy `frontend/.env.example` to `frontend/.env` if the API is not running at `http://localhost:4000/api`.
3. From the repository root run `npm install`.
4. Generate Prisma client and create the database schema: `npm run db:generate`, then `npm run db:migrate`.
5. Start both apps with `npm run dev`.

Frontend: http://localhost:5173  |  API health: http://localhost:4000/api/health

## Useful commands

- `npm run build` builds backend and frontend.
- `npm run db:seed` seeds a development admin and sample analytics data. Development sign-in: `admin@example.com` / `ChangeMe123!`. Change this password immediately and never use it outside local development.

The frontend has a local demo mode when the API is unavailable; API-backed login/register and analytics use the backend endpoints. Do not use demo credentials or development secrets in production. Configure HTTPS, strict CORS origins, a durable JWT secret, database backups, and a production session/token policy before deployment.
