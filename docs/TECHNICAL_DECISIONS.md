# Technical Decisions — CareGrid: Hospital Operations Platform (H01)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## Recorded Architectural & Implementation Decisions
# CareGrid Architectural Decisions (ADRs)

## ADR-001: Modular NestJS + Prisma ORM over Express Monolith
- **Context**: Hospital operations span strict state transitions (admissions, beds, billing) and role-based access rules.
- **Decision**: Use NestJS modular architecture with Prisma `$transaction` and conditional `updateMany` checks.
- **Consequences**: Strong type safety, automatic OpenAPI generation, and atomic bed claims under concurrent load.

## ADR-002: Redis + BullMQ for Billing Hand-Offs
- **Context**: Revenue handoffs require reliable retries and server-side charge reconciliation decoupled from clinical discharge latency.
- **Decision**: Enqueue billing handoffs onto Redis via BullMQ (`BillingProcessor`) rather than synchronous inline billing export.
- **Consequences**: Discharge stays fast even under downstream billing latency; failed handoffs retry automatically with backoff.

## ADR-003: Host-Port Isolation & Host-Network Compose Override
- **Context**: Local host environments may run other PostgreSQL/Next.js instances or restrict Docker bridge `veth` creation.
- **Decision**: Bind CareGrid services to dedicated ports (`5501`, `6381`, `8101`, `4101`) and provide `docker-compose.host.yml` alongside standard `docker-compose.yml`.
- **Consequences**: Zero port collisions and deterministic local verification without altering standard bridge production compose.

- Local Docker networking uses `docker-compose.host.yml` alongside `docker-compose.yml` on hosts where bridge `veth` creation is restricted.
