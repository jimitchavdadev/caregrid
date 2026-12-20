# CareGrid Deployment & Operations Guide

## Containerized Production Topology
- `postgres`: `postgres:16-alpine` with persistent volume `caregrid_pgdata` and `pg_isready` healthcheck.
- `redis`: `redis:7-alpine` backing BullMQ queues and `redis-cli ping` healthcheck.
- `backend`: Multi-stage Node 22 Alpine container running `npx prisma migrate deploy && node dist/main` as non-root `caregrid` user on port `8101`.
- `frontend`: Multi-stage Next.js standalone container running `node server.js` as non-root `caregrid` user on port `4101`.

## Environment Variables
Configure in production secrets manager (never commit `.env`):
- `DATABASE_URL` — PostgreSQL connection URI
- `REDIS_HOST` / `REDIS_PORT_CLIENT` — Redis host and port
- `JWT_SECRET` — Minimum 32-character cryptographically random signing secret
- `CORS_ORIGIN` — Comma-separated allowed frontend origins
- `OTEL_SERVICE_NAME` / `OTEL_EXPORTER_OTLP_ENDPOINT` — OpenTelemetry collector configuration
- `NEXT_PUBLIC_API_URL` — Public API base URL baked into frontend build

## Health & Recovery
- Liveness/readiness endpoint: `GET /api/health` (returns HTTP 200 when Postgres is up and reports Redis status; HTTP 503 if Postgres is unreachable).
- BullMQ jobs retry up to 3 times with exponential backoff (`1000ms` base). Failed jobs remain inspectable in Redis without losing billing draft state in PostgreSQL.
