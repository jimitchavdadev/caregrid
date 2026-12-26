# End-to-End Test Report — CareGrid

**Execution Environment:** NestJS API (`http://localhost:8101/api`), Next.js 15 (`http://localhost:4101`), PostgreSQL 16 (`5501`), Redis 7 (`6381`), Headless Chromium (`chrome-headless-shell` 1243).

## 1. Playwright E2E Coverage (`frontend/e2e/caregrid.spec.ts`)
- Login with seeded `admin@caregrid.local` -> Command Center KPIs & Department Bed Capacity.
- Patient Registration (`Nadia PW*`) + Inline Patient Edit (`allergies: Latex`) + table verification.
- Inpatient Admission -> Bed Transfer -> Discharge (`DISCHARGED`).
- Bed Allocation Matrix, Appointments booking, Staff Rosters, Billing Hand-Offs, Audit Trail + `page.reload()` persistence.
- Desktop (`1440x900`), Tablet (`768x1024`), Mobile (`390x844`) responsive checks: zero horizontal overflow (`scrollWidth <= innerWidth`), zero console errors, zero page errors.

## 2. Backend Integration E2E (`backend/test/api.e2e-spec.ts`)
- Health check (`postgres: up`, `redis: up`), unauthenticated `401`, RBAC `403` (`BILLING` blocked on patient creation), `404` on unknown `patientId`, full Admission -> Discharge -> Billing Charge -> BullMQ `HANDED_OFF` (`BH-*`) verification.
