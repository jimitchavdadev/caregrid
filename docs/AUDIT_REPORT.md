# Independent Software Engineering Audit Report — CareGrid

**Audit Date:** 2026-12-20 / 2026-12-22  
**Branch Audited:** `dev` (commit `449907d`) → remediated on `audit/remediation`  
**Scope:** Full-stack discovery, API/DB/BullMQ/UI/E2E verification, security & code quality audit, and remediation.

## 1. Executive Summary & Baseline Condition
CareGrid is a well-structured NestJS 10 + Prisma + PostgreSQL 16 + Redis/BullMQ + Next.js 15 hospital operations platform. Unlike superficial prototypes, its core domain transactions (atomic `bed.updateMany` conditional allocation, BullMQ billing handoff worker, RBAC guards, OpenTelemetry trace IDs, and AuditLog persistence) are genuinely implemented. However, independent adversarial verification uncovered several concrete defects:
1. **Unauthenticated `useEffect` `401` Flood (`P1`):** Every protected Next.js page executed `apiFetch(...)` on mount before `AuthProvider` confirmed `user`, producing 24 `401 (Unauthorized)` console/network errors during unauthenticated or initial page transitions.
2. **Missing UI for Implemented Backend Endpoints (`P1`):** `PATCH /api/patients/:id` (patient profile update) and `PATCH /api/admissions/:id/transfer` (bed transfer) existed in the API, but had no UI controls in `/patients` or `/admissions`.
3. **Collision-Prone Identifiers (`P1`):** `admissionCode`, `mrn`, and `handoffRef` used `Date.now().toString().slice(-5/-6)` or 4-digit `Math.random()`, risking unique-constraint failures under concurrent requests.
4. **Missing Foreign-Key Existence Guards (`P1`):** `AdmissionsService.admit`, `AppointmentsService.create`, and `RostersService.create` did not check referenced `patientId`/`departmentId`/`staffId`/`doctorId` before `create()`, causing raw Prisma `P2003` errors (`500`) instead of `404 Not Found`.
5. **Test Runner & Config Gaps (`P2`):** `backend/package.json` lacked `test:e2e` script; `frontend/next.config.ts` hardcoded `output: 'standalone'` causing `next start` warnings; `playwright.config.ts` hardcoded `/usr/bin/chromium` (GPU-crash prone in headless container) and `caregrid.spec.ts` omitted admissions, transfers, discharges, appointments, rosters, and responsive checks.
6. **Hardcoded Fallback JWT Secret (`P2`):** `auth.module.ts` and `jwt.strategy.ts` fall back to a static string if `JWT_SECRET` is omitted.
