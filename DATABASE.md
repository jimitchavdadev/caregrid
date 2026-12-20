# CareGrid Database Schema

PostgreSQL 16 managed via Prisma (`backend/prisma/schema.prisma`).

## Entities & Relationships
- **User (`UserRole`)**: Authenticated clinical/ops operators (`ADMIN`, `DOCTOR`, `NURSE`, `OPS_COORDINATOR`, `BILLING`). Optional 1:1 link to `StaffMember`.
- **Department**: Hospital clinical units (`ED`, `ICU`, `CARD`, `GMED`, `PEDS`). Owns `Ward`, `StaffMember`, `Admission`, `Appointment`, and `StaffShift`.
- **Ward & Bed (`BedStatus`)**: Wards belong to a `Department`. Each `Bed` tracks `bedCode`, `roomNumber`, `bedType`, and `status` (`AVAILABLE`, `OCCUPIED`, `CLEANING`, `MAINTENANCE`). Indexed on `[wardId, status]`.
- **Patient**: Demographics, `mrn` (unique), `allergies`, and emergency contact. Indexed on `[lastName, firstName]`.
- **Admission (`AcuityLevel`, `AdmissionStatus`)**: Links `Patient`, `Department`, `Bed`, and attending `StaffMember`. Indexed on `[status, departmentId]` and `[patientId]`.
- **Appointment (`AppointmentStatus`)**: Outpatient consultation windows indexed on `[doctorId, scheduledStart, scheduledEnd]` for conflict checks.
- **StaffShift (`ShiftType`)**: Clinician duty windows indexed on `[staffId, shiftStart, shiftEnd]`.
- **BillingHandoff & BillingChargeItem (`BillingStatus`)**: 1:1 with `Admission`; holds itemized charges and BullMQ `jobId` / `handoffRef`.
- **AuditLog**: Append-only event log capturing actor, action, resource type/id, summary, and OpenTelemetry `traceId`. Indexed on `[resourceType, createdAt]` and `[createdAt]`.

## Seeding Assumptions
- `backend/prisma/seed.ts` populates realistic demonstration departments, wards, beds, patients, staff, and sample encounters only when `User` count is `0`.
