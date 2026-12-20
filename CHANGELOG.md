# CareGrid Changelog

## [1.0.0] - 2026-12-20
### Added
- Initialized CareGrid repository, Docker Compose topology (`postgres`, `redis`, `backend`, `frontend`), and environment templates.
- Implemented Prisma schema (`User`, `Department`, `StaffMember`, `StaffShift`, `Ward`, `Bed`, `Patient`, `Admission`, `Appointment`, `BillingHandoff`, `BillingChargeItem`, `AuditLog`) and deterministic seed dataset.
- Built NestJS 10 API with JWT RBAC, Helmet, Throttler rate limiting, OpenTelemetry SDK tracing, OpenAPI Swagger docs, and BullMQ billing handoff processor.
- Built Next.js 15 App Router clinical operations dashboard and views for patients, admissions, bed allocation, appointments, staff rosters, billing hand-offs, and audit trail.
- Added Jest unit tests, Supertest live PostgreSQL/Redis/BullMQ integration tests, and Playwright Chromium E2E test suite.
