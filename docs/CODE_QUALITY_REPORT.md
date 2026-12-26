# Code Quality & Architecture Report — CareGrid

## 1. Architecture Assessment
Clean NestJS modular architecture (`auth`, `patients`, `beds`, `admissions`, `appointments`, `rosters`, `billing`, `audit`, `dashboard`, `health`) with Prisma multi-file schema (`base.prisma`, `clinical.prisma`, `ops.prisma`) and BullMQ async worker (`BillingProcessor`). Frontend uses Next.js 15 App Router with a typed `apiFetch` client and `AuthProvider`.

## 2. 200-Line Source File Compliance
Every non-generated backend and frontend source file is strictly **under 200 lines** (largest backend source file: `admissions.service.ts` ~155 lines; largest frontend source file: `AppShell.tsx` 145 lines, `admissions/page.tsx` ~152 lines, `patients/page.tsx` ~130 lines).
