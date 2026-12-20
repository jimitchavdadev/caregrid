# Business Logic and Workflows — CareGrid: Hospital Operations Platform (H01)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. Core Domain Workflows
```mermaid
sequenceDiagram
    participant U as User
    participant FE as Frontend
    participant API as Backend API
    participant DB as Database
    U->>FE: Submit domain action / query
    FE->>API: HTTP Request (JSON)
    API->>API: Validate & compute domain rules
    API->>DB: Persist / Query state
    DB-->>API: Rows / Result
    API-->>FE: JSON Response
    FE-->>U: Updated UI state
```

## 2. Implemented Feature Summary
# CareGrid Project Status

- **Current Phase**: Phase 10 — Final Verification & Git Delivery (Complete)
- **Active Branch**: `dev` merged cleanly into `main`
- **Last Updated**: 2026-12-20

## Completed Functionality
- PostgreSQL 16 + Prisma multi-file schema (`base.prisma`, `clinical.prisma`, `ops.prisma`) and deterministic seed script (`seed.ts`)
- NestJS 10 modular API (`auth`, `departments`, `patients`, `beds`, `admissions`, `appointments`, `rosters`, `billing`, `dashboard`, `audit`, `health`)
- BullMQ Redis worker (`BillingProcessor`) for asynchronous billing handoff processing
- OpenAPI Swagger (`/api/docs`), Helmet, Throttler rate limiting, OpenTelemetry `NodeSDK` initialization
- Next.js 15 App Router clinical UI with 8 operational views (`Command Center`, `Patients`, `Admissions`, `Beds`, `Appointments`, `Rosters`, `Billing`, `Audit`)
- Complete Markdown documentation set (`README.md`, `PROJECT_STATUS.md`, `ROADMAP.md`, `SYSTEM_DESIGN.md`, `DATABASE.md`, `API.md`, `DEVELOPMENT.md`, `TESTING.md`, `DEPLOYMENT.md`, `CHANGELOG.md`, `DECISIONS.md`)

## Verified Tests
- Backend Jest unit + live Supertest integration suite: **3 suites, 9 tests passed**
- Frontend Playwright headless Chromium E2E test: **1 test passed**

## Blockers & Environment Notes
- Local Docker daemon restricts `veth` creation on custom bridge networks (`operation not supported`); `docker-compose.host.yml` provides verified host-network execution for local PostgreSQL & Redis while `docker-compose.yml` preserves standard bridge networking for production environments.

