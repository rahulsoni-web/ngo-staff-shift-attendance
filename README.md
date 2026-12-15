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

## Seed Demo Data
1. Add `SEED_PASSWORD` to your local `.env` and set it to a strong password of at least 12 characters. `.env` is ignored by Git; do not commit it.
2. Run `npm run db:seed`. The seed is safe to rerun and creates/updates three demo accounts, two public drives, example shifts, and one attendance record.
3. Use the supplied password with `admin@ngo-demo.example`, `coordinator@ngo-demo.example`, or `staff@ngo-demo.example` to sign in.

## Final Submission Checklist
- [ ] Configure `.env` locally and never commit it.
- [ ] Install dependencies, run migrations, and generate Prisma Client if needed.
- [ ] Run `npm run db:seed` with a locally supplied `SEED_PASSWORD`.
- [ ] Run `npm run build`, `npm test`, and `npx prisma validate`.
- [ ] Start the app with `npm start` and check `/health` and `/drives`.
- [ ] Review `git status`; do not commit `.env`, `node_modules`, or `prisma/dev.db`.
- [ ] Commit the intended source, tests, and documentation changes, then push to GitHub.

## Day 2 API
- `POST /api/auth/register` and `POST /api/auth/login` — create a staff account and receive a JWT.
- `GET /api/auth/me` — return the authenticated user's profile.
- `GET/POST /api/users`, `GET/PATCH/DELETE /api/users/:id` — user management; listing and reading are for admins/coordinators, while creating, updating, and deleting are admin-only.
- `GET/POST /api/drives`, `GET/PATCH/DELETE /api/drives/:id` — authenticated drive management; create/update are for admins/coordinators, and delete is admin-only.
- Protected routes require `Authorization: Bearer <token>`. Request bodies, query parameters, and IDs are validated with Zod; passwords are stored as bcrypt hashes.

## Day 3 API
- `GET/POST /api/shifts`, `GET/PATCH/DELETE /api/shifts/:id` — managers schedule shifts; staff can view their own
- `POST /api/attendance/:shiftId/clock-in` and `/clock-out` — staff record attendance for their assigned shifts
- `GET /api/attendance` and `/api/attendance/:shiftId` — view attendance records
- `GET /api/reports/monthly?month=YYYY-MM&format=json|csv` — export monthly attendance (JSON is the default)

## Day 4 Public Pages
- `GET /drives` — browse and filter public education drives
- `GET /drives/:slug` — view a public drive and its scheduled activities
- EJS-rendered pages include page descriptions, canonical URLs, and Open Graph metadata

## Day 5 Verification
- `npm run build` checks the application and seed script syntax.
- `npm test` runs the automated API and public-page tests.
- `npx prisma validate` validates the Prisma schema.
