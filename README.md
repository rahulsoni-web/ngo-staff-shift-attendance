# NGO Staff Shift & Attendance Backend

Backend + SSR public pages for a non-profit running rural education drives — plan staff shifts, prevent overlaps, record attendance, compute overtime, and export monthly attendance reports.

## Tech Stack
- **Runtime:** Node.js v24
- **Web Framework:** Express 5
- **Database & ORM:** SQLite + Prisma 6
- **Public SSR (SEO):** EJS templates

## 5-Day Build Plan
- **Day 1:** Project setup, Git, folder structure, relational schema + ER diagram, Prisma SQLite first migration
- **Day 2:** Authentication (JWT + roles), input validation, core CRUD APIs (Users, Drives)
- **Day 3:** Shift scheduling with overlap checks, attendance clock-in/out, daily overtime allocation, monthly CSV/JSON export
- **Day 4:** Public SSR pages with EJS (SEO metadata, rural education drives directory & schedule pages)
- **Day 5:** Seed data script, automated tests (`node --test`), final polish & submission checklist

## Setup (Day 1)
1. Copy `.env.example` to `.env`
2. Install dependencies: `npm install`
3. Run migrations: `npx prisma migrate dev`
4. Inspect DB visually: `npm run prisma:studio`

## Day 3 API
- `GET/POST /api/shifts`, `GET/PATCH/DELETE /api/shifts/:id` — managers schedule shifts; staff can view their own
- `POST /api/attendance/:shiftId/clock-in` and `/clock-out` — staff record attendance for their assigned shifts
- `GET /api/attendance` and `/api/attendance/:shiftId` — view attendance records
- `GET /api/reports/monthly?month=YYYY-MM&format=json|csv` — export monthly attendance (JSON is the default)

## Day 4 Public Pages
- `GET /drives` — browse and filter public education drives
- `GET /drives/:slug` — view a public drive and its scheduled activities
- EJS-rendered pages include page descriptions, canonical URLs, and Open Graph metadata
