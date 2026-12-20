# Development and Setup — CareGrid: Hospital Operations Platform (H01)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. Environment Variables (`.env.example`)
- `POSTGRES_USER`
- `POSTGRES_PASSWORD`
- `POSTGRES_DB`
- `POSTGRES_PORT`
- `REDIS_PORT`
- `API_PORT`
- `DATABASE_URL`
- `REDIS_HOST`
- `REDIS_PORT_CLIENT`
- `JWT_SECRET`
- `JWT_EXPIRES_IN`
- `OTEL_SERVICE_NAME`
- `OTEL_EXPORTER_OTLP_ENDPOINT`
- `WEB_PORT`
- `NEXT_PUBLIC_API_URL`

## 2. Setup Instructions (from `README.md`)
# CareGrid: Hospital Operations Platform

CareGrid is a full-stack hospital operations coordination platform designed to unify patient registration, inpatient admissions, real-time bed allocation, appointment scheduling, staff shift rosters, asynchronous billing hand-offs, and immutable audit trails across hospital departments.

## Problem & Solution
Hospital operations teams frequently coordinate bed capacity, discharges, physician schedules, and revenue hand-offs across disconnected spreadsheets or siloed legacy tools. CareGrid solves this with:
- **Atomic Bed & Admission Transactions**: Prevents double-booking beds or admitting a patient to multiple active beds simultaneously using PostgreSQL row-level conditional updates inside Prisma transactions.
- **Conflict-Checked Scheduling & Rosters**: Validates overlapping physician consultations and clinician duty shifts before persisting.
- **Asynchronous Billing Hand-Off Pipeline**: Automatically initializes an encounter billing handoff upon admission, allows itemized charge addition, and dispatches verified hand-offs via a Redis-backed BullMQ worker with exponential retry backoff.
- **Full Auditability & Tracing**: Every clinical or operational mutation writes an immutable `AuditLog` entry tagged with OpenTelemetry trace context.

## Technology Stack
- **Frontend**: Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Backend**: NestJS 10, TypeScript, Prisma ORM, BullMQ, OpenAPI/Swagger, OpenTelemetry (`@opentelemetry/sdk-node`)
- **Data & Messaging**: PostgreSQL 16, Redis 7
- **Testing & Tooling**: Jest, Supertest, Playwright (headless Chromium), Docker & Docker Compose

## Quick Start
```bash
cp .env.example .env
docker compose up -d postgres redis   # or include -f docker-compose.host.yml if bridge veth is unavailable

cd backend
npm install
npx prisma generate
npx prisma db push
npm run prisma:seed
npm run start:dev   # http://localhost:8101/api (Swagger: /api/docs)

cd ../frontend
npm install
npm run dev         # http://localhost:4101
```

## Seeded Local Demonstration Accounts
- **Ops Admin**: `admin@caregrid.local` / `CareGrid!2026`
- **Doctor**: `doctor@caregrid.local` / `CareGrid!2026`
- **Nurse**: `nurse@caregrid.local` / `CareGrid!2026`
- **Billing**: `billing@caregrid.local` / `CareGrid!2026`

