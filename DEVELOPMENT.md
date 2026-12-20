# CareGrid Development Guide

## Prerequisites
- Node.js 22+ (tested on Node v26.15.0)
- Docker & Docker Compose
- Chromium (`/usr/bin/chromium`) for Playwright E2E tests

## Environment Setup
1. Copy `.env.example` to `.env` at the repository root.
2. Start PostgreSQL 16 (port `5501`) and Redis 7 (port `6381`):
   - Standard Docker bridge environment: `docker compose up -d postgres redis`
   - Host-network fallback (if kernel bridge/veth is unavailable): `docker compose -f docker-compose.yml -f docker-compose.host.yml up -d postgres redis`

## Common Commands
### Backend (`backend/`)
- `npm install` — Install dependencies
- `npx prisma generate && npx prisma db push` — Sync Prisma client & schema
- `npm run prisma:seed` — Seed local demo data
- `npm run lint` — TypeScript strict typecheck (`tsc --noEmit`)
- `npm run build` — Compile NestJS production bundle (`dist/`)
- `npm test` — Execute Jest unit and Supertest live integration tests
- `npm run start:dev` — Run watch-mode API server on port `8101`

### Frontend (`frontend/`)
- `npm install` — Install dependencies
- `npm run lint` — TypeScript typecheck
- `npm run build` — Build standalone Next.js production bundle
- `npm run dev` — Run development server on port `4101`
- `npm run test:e2e` — Run Playwright E2E tests against live frontend + backend
