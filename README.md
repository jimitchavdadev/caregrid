# CareGrid — Hospital Operations Coordination Platform

![Next.js](https://img.shields.io/badge/Next.js-15-000000?style=flat-square&logo=nextdotjs)
![NestJS](https://img.shields.io/badge/NestJS-10-E0234E?style=flat-square&logo=nestjs&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-5.22-2D3748?style=flat-square&logo=prisma)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Redis](https://img.shields.io/badge/Redis%20%2B%20BullMQ-7-DC382D?style=flat-square&logo=redis&logoColor=white)

**CareGrid** is a full-stack hospital operations coordination platform unifying patient registration, inpatient admissions, real-time bed allocation, physician appointment scheduling, clinician shift rosters, asynchronous billing hand-offs, and immutable OpenTelemetry-correlated audit trails.

---

## Table of Contents

- [Real-World Problem & Value Proposition](#real-world-problem--value-proposition)
- [Key Capabilities](#key-capabilities)
- [Application Screenshots](#application-screenshots)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Major Workflows](#major-workflows)
- [Core Modules & Directory Structure](#core-modules--directory-structure)
- [Database & Data Model Overview](#database--data-model-overview)
- [API & Integration Overview](#api--integration-overview)
- [Authentication & Security Approach](#authentication--security-approach)
- [Installation & Local Setup](#installation--local-setup)
- [Environment Configuration](#environment-configuration)
- [Running the Application](#running-the-application)
- [Running Automated Tests](#running-automated-tests)
- [Verification Results](#verification-results)
- [Limitations & Known Issues](#limitations--known-issues)
- [Development Roadmap](#development-roadmap)
- [Documentation Index](#documentation-index)
- [Contributing](#contributing)

---

## Real-World Problem & Value Proposition

Hospital bed managers, charge nurses, physicians, and billing coordinators often operate across disconnected spreadsheets and legacy point tools—causing bed double-bookings, delayed discharges, scheduling collisions, and lost revenue hand-offs. CareGrid solves this with:

- **Atomic Bed & Admission Transactions**: Uses PostgreSQL conditional `updateMany` inside Prisma transactions so concurrent admission or transfer requests cannot double-book a bed.
- **Conflict-Checked Scheduling & Rosters**: Rejects overlapping physician appointments and clinician shift assignments at the database/service layer.
- **Asynchronous Billing Hand-Off Pipeline**: Automatically initializes a billing handoff upon inpatient admission and dispatches verified handoffs via a Redis-backed **BullMQ** worker with exponential retry backoff.
- **Immutable Audit & Trace Correlation**: Persists an `AuditLog` record on clinical/operational mutations tagged with OpenTelemetry trace context.

---

## Key Capabilities

| Capability | Description | Verification Status |
|---|---|---|
| **Operations Command Center** | Live department bed occupancy, active admissions, scheduled appointments, and billing queue metrics. | Verified (Jest + Playwright E2E) |
| **Patient Registry** | Register patients with UUID-backed MRNs, search records, and perform inline demographic/allergy edits (`PATCH /api/patients/:id`). | Verified (Jest + Playwright E2E) |
| **Admissions & Bed Transfers** | Admit patients with atomic bed locking, transfer beds (`PATCH /api/admissions/:id/transfer`), and discharge patients cleanly. | Verified (Jest E2E + Playwright E2E) |
| **Bed Allocation Matrix** | Visual department/ward bed status (`AVAILABLE`, `OCCUPIED`, `MAINTENANCE`) with live updates. | Verified (Playwright E2E) |
| **Appointments & Staff Rosters** | Overlap-checked consultation booking and clinician shift management. | Verified (Jest + Playwright E2E) |
| **Billing Hand-Offs (BullMQ)** | Add itemized charges and enqueue asynchronous billing dispatch jobs with retry backoff. | Verified (Jest `api.e2e-spec.ts`) |
| **Immutable Audit Trail** | Filterable operational audit log persisted in PostgreSQL. | Verified (Playwright E2E) |

---

## Application Screenshots

All screenshots below were captured directly from the live Next.js + NestJS + PostgreSQL + Redis stack using headless Chromium.

| Sign-In Screen | Operations Command Center |
|---|---|
| ![CareGrid Login](docs/assets/screenshots/login.png) | ![CareGrid Dashboard](docs/assets/screenshots/dashboard.png) |

| Patient Registry | Admissions & Bed Assignment |
|---|---|
| ![CareGrid Patients](docs/assets/screenshots/patients-registry.png) | ![CareGrid Admissions](docs/assets/screenshots/admissions.png) |

| Bed Allocation Matrix | Mobile Responsive Layout (`390x844`) |
|---|---|
| ![CareGrid Bed Matrix](docs/assets/screenshots/bed-allocation.png) | ![CareGrid Mobile](docs/assets/screenshots/mobile-dashboard.png) |

---

## Technology Stack

- **Frontend**: Next.js 15 (App Router), React 19, TypeScript 5.6, Tailwind CSS v4, Lucide React
- **Backend**: NestJS 10, Prisma ORM 5.22, BullMQ, Passport JWT, `bcryptjs`, `helmet`, `@nestjs/throttler`, Swagger/OpenAPI, OpenTelemetry (`@opentelemetry/sdk-node`)
- **Data & Messaging**: PostgreSQL 16, Redis 7
- **Testing**: Jest, Supertest, Playwright (headless Chromium)

---

## System Architecture

```mermaid
flowchart LR
    UI["Next.js 15 App (:4101)"] -->|REST + JWT Bearer| API["NestJS 10 API (:8101/api)"]
    API -->|Prisma Transactions| PG[("PostgreSQL 16 (:5501)")]
    API -->|Enqueue Billing Jobs| REDIS[("Redis 7 (:6381)")]
    REDIS --> WORKER["BullMQ Billing Worker"]
    WORKER -->|Update Dispatch Status| PG
    API -->|Swagger Docs| SWAGGER["/api/docs"]
```

---

## Major Workflows

1. **Admit -> Allocate Bed -> Transfer -> Discharge**:
   - Creating an admission checks patient/bed existence (`404` if missing), atomically flips bed status from `AVAILABLE` to `OCCUPIED` inside `$transaction`, creates the `Admission` and an initial `BillingHandoff`, and logs an `AuditLog` entry.
   - Transferring atomically releases the old bed and locks the destination bed; discharging frees the occupied bed.
2. **Billing Charge -> BullMQ Dispatch**:
   - Billing staff attach itemized charges to an encounter handoff and trigger dispatch; BullMQ processes the job asynchronously with exponential backoff retries.

---

## Core Modules & Directory Structure

```text
caregrid/
├── backend/
│   ├── prisma/
│   │   ├── schema/                  # Multi-file Prisma schema (ops, clinical, billing)
│   │   └── seed.ts                  # Idempotent hospital, ward, bed, user & patient seed
│   ├── src/
│   │   ├── auth/                    # JWT auth, Passport strategy, RolesGuard
│   │   ├── patients/                # Patient registry CRUD
│   │   ├── admissions/              # Atomic admission, transfer & discharge service
│   │   ├── beds/                    # Bed availability & allocation matrix
│   │   ├── appointments/            # Overlap-checked scheduling
│   │   ├── rosters/                 # Clinician shift management
│   │   ├── billing/                 # Billing handoffs & BullMQ processor
│   │   └── audit/                   # Immutable AuditLog service
│   └── test/                        # Jest unit & Supertest api.e2e-spec.ts
├── frontend/
│   ├── src/app/                     # Next.js 15 App Router pages (8 routes)
│   ├── src/components/              # Modular clinical & shell components
│   └── e2e/caregrid.spec.ts         # Full Playwright browser E2E suite
├── docs/                            # Audit, architecture, security & test reports
├── docker-compose.yml               # Postgres, Redis, backend, frontend
└── docker-compose.host.yml          # Host-network override
```

---

## Database & Data Model Overview

Multi-file Prisma schema (`backend/prisma/schema/`):
- `User`, `Department`, `Ward`, `Bed`
- `Patient`, `Admission` (with `admissionCode` UUID and active admission linkage)
- `Appointment`, `StaffRoster`
- `BillingHandoff`, `BillingLineItem`
- `AuditLog`

---

## API & Integration Overview

Interactive OpenAPI documentation is served at `/api/docs` when the backend is running. Core route groups under `/api`:

- `GET /api/health` — Probes PostgreSQL and Redis readiness
- `POST /api/auth/login`, `POST /api/auth/register` — Authentication & user creation
- `GET/POST/PATCH /api/patients` — Patient registry & inline edits
- `GET/POST /api/admissions`, `PATCH /api/admissions/:id/transfer`, `PATCH /api/admissions/:id/discharge`
- `GET /api/beds`, `GET /api/dashboard`
- `GET/POST /api/appointments`, `GET/POST /api/rosters`
- `GET /api/billing/handoffs`, `POST /api/billing/handoffs/:id/items`, `POST /api/billing/handoffs/:id/dispatch`
- `GET /api/audit`

---

## Authentication & Security Approach

- **Implemented Controls**:
  - `bcrypt` password hashing and stateless JWT authentication (`JwtAuthGuard`).
  - Role-based authorization (`RolesGuard` supporting `ADMIN`, `DOCTOR`, `NURSE`, `BILLING`).
  - `helmet()` HTTP security headers, `@nestjs/throttler` rate limiting, global `ValidationPipe` (`whitelist: true`, `forbidNonWhitelisted: true`), and explicit CORS origin allowlist.
- **Seeded Local Demo Accounts** (Password: `CareGrid!2026`):
  - `admin@caregrid.local` (`ADMIN`)
  - `doctor@caregrid.local` (`DOCTOR`)
  - `nurse@caregrid.local` (`NURSE`)
  - `billing@caregrid.local` (`BILLING`)

---

## Installation & Local Setup

```bash
cp .env.example .env

# Start PostgreSQL (5501) and Redis (6381)
docker compose -f docker-compose.yml -f docker-compose.host.yml up -d postgres redis

cd backend
npm install
npx prisma generate
npx prisma db push
npm run prisma:seed
cd ..

cd frontend && npm install && cd ..
```

---

## Environment Configuration

| Variable | Default | Description |
|---|---|---|
| `POSTGRES_PORT` | `5501` | PostgreSQL port |
| `REDIS_PORT` | `6381` | Redis port |
| `API_PORT` | `8101` | NestJS API port |
| `JWT_SECRET` | Dev fallback in `.env.example` | Must be overridden with >=32-char secret in production |
| `NEXT_PUBLIC_API_URL` | `http://localhost:8101/api` | Frontend API base URL |

---

## Running the Application

```bash
# Terminal 1: Backend API (http://localhost:8101/api, Swagger: /api/docs)
cd backend && npm run start:dev

# Terminal 2: Frontend UI (http://localhost:4101)
cd frontend && npm run dev
```

---

## Running Automated Tests

```bash
# Backend typecheck, build, unit tests, and live Postgres/Redis/BullMQ E2E
cd backend
npm run lint && npm run build
npm test
npm run test:e2e

# Frontend typecheck, build, and Playwright browser E2E
cd ../frontend
npm run lint && npm run build
npm run test:e2e
```

---

## Verification Results

- **Backend Unit Tests (`npm test`)**: `5/5` passed.
- **Backend API/BullMQ E2E (`npm run test:e2e`)**: `5/5` passed against live PostgreSQL + Redis.
- **Frontend Build & Typecheck**: `tsc --noEmit` and `next build` passed.
- **Playwright E2E (`caregrid.spec.ts`)**: `1/1` full clinical workflow passed across desktop (`1440x900`), tablet (`768x1024`), and mobile (`390x844`) with zero horizontal overflow and zero console/page errors.
- **Audit Gate**: **D — Demonstration Ready** (see [FINAL_QUALITY_REPORT.md](docs/FINAL_QUALITY_REPORT.md)).

---

## Limitations & Known Issues

- **Client Token Storage**: JWT is stored in browser `localStorage` for demonstration convenience; production deployments should migrate to `HttpOnly` cookies with refresh rotation.
- **Static `JWT_SECRET` Fallback**: Development config includes a fallback secret if `JWT_SECRET` is unset; production environments must fail fast on missing secrets.
- **User Registration UI**: `POST /api/auth/register` exists on the backend but has no Admin user management UI screen.
- **Pagination**: List endpoints return unpaginated datasets suitable for small/medium hospital seeds.

---

## Development Roadmap

1. Migrate JWT storage to `HttpOnly` cookies and enforce startup failure when `JWT_SECRET` is missing in production.
2. Add Admin User Management UI and server-side pagination on patient/audit tables.
3. Generate versioned Prisma migrations (`prisma migrate`) to replace `db push` for production rollouts.

---

## Documentation Index

- [API.md](API.md) · [DATABASE.md](DATABASE.md) · [SYSTEM_DESIGN.md](SYSTEM_DESIGN.md) · [DEPLOYMENT.md](DEPLOYMENT.md)
- [Initial Audit Report](docs/AUDIT_REPORT.md) · [Feature Verification Matrix](docs/FEATURE_VERIFICATION_MATRIX.md) · [Defect Register](docs/DEFECT_REGISTER.md)
- [Security Audit](docs/SECURITY_AUDIT.md) · [E2E Test Report](docs/E2E_TEST_REPORT.md) · [Final Quality Report](docs/FINAL_QUALITY_REPORT.md)

---

## Contributing

1. Branch from `dev` (`git checkout -b feat/<topic>`).
2. Keep NestJS and Next.js source files modular (`<=200` lines).
3. Run backend unit/E2E tests and frontend Playwright E2E before opening a pull request.

## License

Copyright 2026 Jimit Chavda. Licensed under the [Apache License, Version 2.0](LICENSE).
