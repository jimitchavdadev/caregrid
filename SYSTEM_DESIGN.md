# CareGrid System Design

## Architecture Overview
CareGrid uses a decoupled two-tier service architecture backed by PostgreSQL 16 and Redis 7:

1. **Next.js App Router Frontend (`frontend/`)**:
   - Client-authenticated clinical command interface using JWT Bearer tokens stored in `localStorage`.
   - Dedicated operational views: Command Center (`/`), Patients (`/patients`), Admissions (`/admissions`), Bed Allocation (`/beds`), Appointments (`/appointments`), Staff Rosters (`/rosters`), Billing Hand-Offs (`/billing`), and Audit Trail (`/audit`).
2. **NestJS Modular API & Worker (`backend/`)**:
   - Modular domain boundaries (`auth`, `departments`, `patients`, `beds`, `admissions`, `appointments`, `rosters`, `billing`, `dashboard`, `audit`, `health`).
   - Security middleware: Helmet HTTP headers, CORS restriction, `@nestjs/throttler` rate limiting (`300 req/min`), global `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`), `JwtAuthGuard`, and `RolesGuard`.
   - Observability: OpenTelemetry `NodeSDK` HTTP instrumentation initialized before Nest bootstrap, structured JSON request logging via `LoggingInterceptor`, and global exception formatting via `GlobalHttpExceptionFilter`.
3. **BullMQ Billing Hand-Off Worker**:
   - `BillingService.submitHandoff` enqueues `dispatch-billing-handoff` jobs onto Redis queue `billing-handoff`.
   - `BillingProcessor` recomputes line-item totals server-side, issues a unique `BH-YYYY-XXXXXX` handoff reference, transitions status to `HANDED_OFF`, and writes an audit event.

## Key Data Flows
- **Admission -> Bed Lock -> Billing Draft**: Inside `prisma.$transaction`, CareGrid verifies no active admission exists for the patient, atomically claims the bed (`WHERE id = bedId AND status = 'AVAILABLE'`), inserts the `Admission`, and creates a `DRAFT` `BillingHandoff` with initial bed-day charge.
- **Discharge -> Cleaning -> Handoff**: Discharging marks `Admission.status = DISCHARGED`, updates `Bed.status = CLEANING`, and unlocks billing handoff submission.
