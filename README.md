# Team Task & Activity Tracker

Express + Prisma + PostgreSQL API with a Next.js (App Router) frontend.

## Setup
1. `docker compose up -d` (PostgreSQL)
2. `cd backend && cp .env` (fill in values), then `npm install`
3. `npx prisma generate && npx prisma migrate dev`
4. `npm run dev` (API on :3000)
5. `cd frontend && cp .env.local`, then `npm install && npm run dev`

## API
Auth: POST /api/auth/register, POST /api/auth/login, GET /api/auth/me
Projects: POST/GET /api/projects, GET/PATCH/DELETE /api/projects/:id
Members: POST /api/projects/:id/members, DELETE /api/projects/:id/members/:userId
Tasks: POST/GET /api/projects/:id/tasks (status, priority, search, page, limit),
GET/PATCH/DELETE /api/projects/:id/tasks/:taskId

## Not implemented
Redis caching and rate limiting, BullMQ, automated tests.