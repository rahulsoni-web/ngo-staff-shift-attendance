# Entity-Relationship (ER) Diagram

This database uses **4 normalized tables (3NF)** in SQLite managed by Prisma:

1. **User** — NGO staff, field educators, coordinators, and admins.
2. **Drive** — Rural education drives / camps (with `slug` and `isPublic` for SEO-friendly SSR pages).
3. **Shift** — Scheduled shifts assigning a `User` to a `Drive` between `startTime` and `endTime`.
4. **Attendance** — Clock-in/out log linked 1-to-1 with a `Shift`, storing `workedMinutes` and `overtimeMinutes`.

## Mermaid ER Diagram

```mermaid
erDiagram
    User ||--o{ Shift : "is assigned"
    Drive ||--o{ Shift : "hosts"
    Shift ||--o| Attendance : "records"

    User {
        Int id PK
        String name
        String email UK
        String passwordHash
        String role
        String phone
        String designation
        Int dailyRegularMinutes
        Boolean isActive
        DateTime createdAt
        DateTime updatedAt
    }

    Drive {
        Int id PK
        String title
        String slug UK
        String location
        String district
        String description
        DateTime startDate
        DateTime endDate
        Boolean isPublic
        DateTime createdAt
        DateTime updatedAt
    }

    Shift {
        Int id PK
        Int userId FK
        Int driveId FK
        String title
        DateTime startTime
        DateTime endTime
        String status
        String notes
        DateTime createdAt
        DateTime updatedAt
    }

    Attendance {
        Int id PK
        Int shiftId FK "Unique"
        DateTime clockIn
        DateTime clockOut
        String status
        Int workedMinutes
        Int overtimeMinutes
        String notes
        DateTime createdAt
        DateTime updatedAt
    }
```

## Relationships Summary

- **User (1) → Shift (0..N):** One staff member can be scheduled for many shifts over time.
- **Drive (1) → Shift (0..N):** One rural education drive hosts many shifts.
- **Shift (1) → Attendance (0..1):** Each scheduled shift has at most one attendance record (`shiftId` is both a Foreign Key and Unique).
