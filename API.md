# CareGrid API Contract

Base URL: `http://localhost:8101/api` | Interactive OpenAPI Swagger UI: `http://localhost:8101/api/docs`

All endpoints except `POST /api/auth/login` and `GET /api/health` require `Authorization: Bearer <jwt>`.

## Endpoints
- `GET /api/health` — Checks live PostgreSQL (`SELECT 1`) and Redis (`PING`) health.
- `POST /api/auth/login` — Authenticates email/password and returns `{ accessToken, user }`.
- `GET /api/auth/me` — Returns current authenticated user profile.
- `POST /api/auth/register` — (`ADMIN`) Registers a new platform user.
- `GET /api/dashboard/summary` — Returns KPIs, acuity breakdown, department bed occupancy, and recent audit logs.
- `GET /api/departments` / `GET /api/departments/staff` — Lists departments and clinical staff.
- `GET /api/patients?search=` / `GET /api/patients/:id` / `POST /api/patients` / `PATCH /api/patients/:id` — Patient registry operations.
- `GET /api/beds?departmentId=&status=` / `PATCH /api/beds/:id/status` — Bed inventory and housekeeping transitions.
- `GET /api/admissions?status=` / `POST /api/admissions` / `PATCH /api/admissions/:id/transfer` / `POST /api/admissions/:id/discharge` — Inpatient admission lifecycle.
- `GET /api/appointments` / `POST /api/appointments` / `PATCH /api/appointments/:id/status` — Conflict-checked outpatient scheduling.
- `GET /api/rosters` / `POST /api/rosters` / `DELETE /api/rosters/:id` — Clinician shift roster management.
- `GET /api/billing` / `POST /api/billing/:id/charges` / `POST /api/billing/:id/handoff` / `POST /api/billing/:id/settle` — Billing charges and BullMQ handoff triggers.
- `GET /api/audit-logs?resourceType=&action=&limit=` — Immutable audit trail queries.

## Error Convention
All errors return structured JSON from `GlobalHttpExceptionFilter`:
```json
{
  "statusCode": 409,
  "error": "CONFLICT",
  "message": "Bed ICU-201 is currently OCCUPIED",
  "path": "/api/admissions",
  "traceId": null,
  "timestamp": "2026-12-20T06:40:00.000Z"
}
```
