# Security Audit — CareGrid

## 1. Verified Controls
- **Authentication & Passwords:** `bcryptjs` (cost 10) password hashing; JWT Bearer authentication via `JwtAuthGuard` on all clinical/ops endpoints (`/api/health` and `/api/auth/login` public).
- **RBAC:** `RolesGuard` + `@Roles(...)` enforces role permissions across `ADMIN`, `DOCTOR`, `NURSE`, `OPS_COORDINATOR`, and `BILLING`. Verified `403 Forbidden` when `BILLING` attempts `POST /api/patients`.
- **Validation & Headers:** Global `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })`, `helmet()`, explicit `CORS_ORIGIN`, `@nestjs/throttler` rate limiting (`300` req/60s), and parameterized Prisma queries.
- **Auditability:** Immutable `AuditLog` entries with actor ID/email/role and OpenTelemetry `traceId`.

## 2. Unresolved Risks & Recommendations
- **JWT Secret Fallback (P2):** `auth.module.ts` and `jwt.strategy.ts` define a hardcoded fallback secret string when `JWT_SECRET` is unset. Fail fast on startup when `NODE_ENV === 'production'` and `JWT_SECRET` is absent.
- **Refresh Tokens / Revocation:** Single 8h JWT stored in `localStorage` has no server-side revocation list; consider HttpOnly cookies and token revocation for production.
