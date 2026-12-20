# Codebase Guide — CareGrid: Hospital Operations Platform (H01)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. Directory & File Inventory
Total tracked source/config files (excluding `node_modules`, `.next`, `.git`, build caches): **110**

```text
.dockerignore
.env
.env.example
.gitignore
API.md
CHANGELOG.md
DATABASE.md
DECISIONS.md
DEPLOYMENT.md
DEVELOPMENT.md
PROJECT_STATUS.md
README.md
ROADMAP.md
SYSTEM_DESIGN.md
TESTING.md
docker-compose.host.yml
docker-compose.yml
backend/Dockerfile
backend/jest.config.ts
backend/nest-cli.json
backend/package-lock.json
backend/package.json
backend/tsconfig.build.json
backend/tsconfig.json
backend/prisma/seed-data.ts
backend/prisma/seed.ts
backend/prisma/schema/base.prisma
backend/prisma/schema/clinical.prisma
backend/prisma/schema/ops.prisma
backend/src/app.module.ts
backend/src/main.ts
backend/src/admissions/admissions.controller.ts
backend/src/admissions/admissions.module.ts
backend/src/admissions/admissions.service.ts
backend/src/admissions/dto/admission.dto.ts
backend/src/appointments/appointments.controller.ts
backend/src/appointments/appointments.module.ts
backend/src/appointments/appointments.service.ts
backend/src/appointments/dto/appointment.dto.ts
backend/src/audit/audit.controller.ts
backend/src/audit/audit.module.ts
backend/src/audit/audit.service.ts
backend/src/auth/auth.controller.ts
backend/src/auth/auth.module.ts
backend/src/auth/auth.service.ts
backend/src/auth/jwt.strategy.ts
backend/src/auth/dto/auth.dto.ts
backend/src/beds/beds.controller.ts
backend/src/beds/beds.module.ts
backend/src/beds/beds.service.ts
backend/src/beds/dto/bed.dto.ts
backend/src/billing/billing.controller.ts
backend/src/billing/billing.module.ts
backend/src/billing/billing.processor.ts
backend/src/billing/billing.service.ts
backend/src/billing/dto/billing.dto.ts
backend/src/common/decorators/current-user.decorator.ts
backend/src/common/decorators/roles.decorator.ts
backend/src/common/filters/http-exception.filter.ts
backend/src/common/guards/jwt-auth.guard.ts
backend/src/common/guards/roles.guard.ts
backend/src/common/interceptors/logging.interceptor.ts
backend/src/dashboard/dashboard.controller.ts
backend/src/dashboard/dashboard.module.ts
backend/src/dashboard/dashboard.service.ts
backend/src/departments/departments.controller.ts
backend/src/departments/departments.module.ts
backend/src/departments/departments.service.ts
backend/src/health/health.controller.ts
backend/src/health/health.module.ts
backend/src/patients/patients.controller.ts
backend/src/patients/patients.module.ts
backend/src/patients/patients.service.ts
backend/src/patients/dto/patient.dto.ts
backend/src/prisma/prisma.module.ts
backend/src/prisma/prisma.service.ts
backend/src/rosters/rosters.controller.ts
backend/src/rosters/rosters.module.ts
backend/src/rosters/rosters.service.ts
backend/src/rosters/dto/roster.dto.ts
... (30 more files)
```

## 2. Entry Points & Key Files
- **Frontend entry/pages:**
- `frontend/src/app/page.tsx`
- `frontend/src/app/admissions/page.tsx`
- `frontend/src/app/appointments/page.tsx`
- `frontend/src/app/audit/page.tsx`
- `frontend/src/app/beds/page.tsx`
- `frontend/src/app/billing/page.tsx`
- `frontend/src/app/login/page.tsx`
- `frontend/src/app/patients/page.tsx`
- `frontend/src/app/rosters/page.tsx`
- **Test suites:**
- `backend/test/admissions.service.spec.ts`
- `backend/test/appointments.service.spec.ts`
- `frontend/e2e/caregrid.spec.ts`

## 3. Dependency Management
- **Backend packages:** @nestjs/bullmq, @nestjs/cli, @nestjs/common, @nestjs/core, @nestjs/jwt, @nestjs/passport, @nestjs/platform-express, @nestjs/swagger, @nestjs/throttler, @opentelemetry/api, @opentelemetry/instrumentation-http, @opentelemetry/resources, @opentelemetry/sdk-node, @opentelemetry/semantic-conventions, @prisma/client, bcryptjs, bullmq, class-transformer, class-validator, helmet, ioredis, passport, passport-jwt, reflect-metadata, rxjs
- **Frontend packages:** @playwright/test, @tailwindcss/postcss, @types/node, @types/react, @types/react-dom, lucide-react, next, react, react-dom, tailwindcss, typescript
