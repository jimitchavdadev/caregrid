# Database and Data Model — CareGrid: Hospital Operations Platform (H01)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. Database Technology
- Infrastructure images: postgres:16-alpine, redis:7-alpine

## 2. Detected Entities / Tables
- `User`
- `Department`
- `StaffMember`
- `AuditLog`
- `Ward`
- `Bed`
- `Patient`
- `Admission`
- `StaffShift`
- `Appointment`
- `BillingHandoff`
- `BillingChargeItem`

## 3. Entity Relationship Diagram
```mermaid
erDiagram
    User {
        int id PK
    }
    Department {
        int id PK
    }
    StaffMember {
        int id PK
    }
    AuditLog {
        int id PK
    }
    Ward {
        int id PK
    }
    Bed {
        int id PK
    }
    Patient {
        int id PK
    }
    Admission {
        int id PK
    }
    StaffShift {
        int id PK
    }
    Appointment {
        int id PK
    }
```

## 4. Migrations & Seed Data
- Schema creation and seed data are executed during service startup or via project migration commands documented in `DEVELOPMENT_AND_SETUP.md`.
