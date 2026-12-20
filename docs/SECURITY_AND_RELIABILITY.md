# Security and Reliability — CareGrid: Hospital Operations Platform (H01)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. Input Validation & Data Protection
- Server-side validation enforces required fields and numeric/domain bounds on write endpoints.
- Parameterized SQL / ORM queries prevent SQL injection.
- Environment configuration is separated into `.env` (gitignored) and `.env.example`.

## 2. Environment Variables Referenced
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

## 3. Reliability & Known Limitations
- Local development uses containerized databases via `docker-compose.yml` and `docker-compose.host.yml`.
- Production hardening (TLS termination, secret vault integration, external SSO) is `PLANNED` unless explicitly configured in the project's auth module.
