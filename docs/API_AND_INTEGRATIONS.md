# API and Integrations — CareGrid: Hospital Operations Platform (H01)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. API Architecture
JSON-over-HTTP REST API serving the frontend application and automated test clients.

## 2. Detected Endpoints
- `GET /admissions`
- `POST /admissions`
- `PATCH /admissions/:id/transfer`
- `POST /admissions/:id/discharge`
- `GET /appointments`
- `POST /appointments`
- `PATCH /appointments/:id/status`
- `GET /audit-logs`
- `POST /auth/login`
- `GET /auth/me`
- `POST /auth/register`
- `GET /beds`
- `PATCH /beds/:id/status`
- `GET /billing`
- `POST /billing/:id/charges`
- `POST /billing/:id/handoff`
- `POST /billing/:id/settle`
- `GET /dashboard/summary`
- `GET /departments`
- `GET /departments/staff`
- `GET /health`
- `GET /patients`
- `GET /patients/:id`
- `POST /patients`
- `PATCH /patients/:id`
- `GET /rosters`
- `POST /rosters`
- `DELETE /rosters/:id`

## 3. Validation & Error Responses
- Malformed JSON or missing required parameters return `400 Bad Request` or `422 Unprocessable Entity`.
- Missing resources return `404 Not Found`.
