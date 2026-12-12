# EVENTORA — One Platform. Every Event. Zero Chaos.

**EVENTORA** is a full-stack event management ecosystem built with **Next.js App Router**, **TypeScript**, **Tailwind CSS**, **PostgreSQL / Supabase**, **Zod**, **Recharts**, and **QRCode**. It unifies event discovery, capacity-locked registrations, automated FIFO waitlist promotion, opaque QR SmartPass ticketing, live attendance check-ins, and role-based governance into one cohesive platform.

---

## Problem Statement & Solution Mapping

Organisers and participants commonly struggle with disconnected forms, manual registration spreadsheets, race-condition overbookings, uncoordinated waitlist communication, and slow door check-ins.

| Operational Challenge | EVENTORA Solution |
| --- | --- |
| Fragmented registration & announcements | Unified discovery, registration ledger, and automatic in-app notification fan-out |
| Seat overbooking under concurrent load | **SmartFlow Capacity Guard** using PostgreSQL `FOR UPDATE` row locks / serialized transactions |
| Empty seats left behind on cancellations | **Intelligent FIFO Waitlist** that auto-promotes the next participant and activates their QR pass |
| Spoofable tickets & duplicate check-ins | **QR SmartPass** (opaque 128-bit ticket IDs with zero PII) + **Live Attendance Pulse** duplicate check-in lock |
| Unexplained event traction | **Event Health** deterministic telemetry (`Healthy`, `Filling Fast`, `Fully Booked`, `Registration Closed`) |

---

## Architecture & Role-Based Workspaces

EVENTORA provides **three distinct user roles** with **purpose-built workspace layouts** and **server-enforced permissions**:

1. **Participant (`/dashboard/...`) — Focus-First Pass Dock**
   - Public discovery with search, category, mode (`online`/`offline`/`hybrid`), location, date window, availability filters, and sorting.
   - Registration workflow with duplicate prevention, cancellation, and live status tracking (`Pending`, `Confirmed`, `Waitlisted`, `Rejected`, `Cancelled`, `Attended`).
   - QR SmartPass Wallet (`/dashboard/tickets`), Notification Centre (`/dashboard/notifications`), Participation History (`/dashboard/history`), and Profile (`/dashboard/profile`).

2. **Event Organiser (`/organiser/...`) — Operational Mission Control**
   - Left vignette rail navigation across Event Creation, Draft/Publish management, Editing, Registrations Table, Participant Directory, Announcements Broadcast, Recharts Analytics, and **Live Attendance Pulse Check-In**.
   - Scoped ownership: organisers can only manage, export CSVs, approve/reject, or check in tickets for events they own.

3. **Super Admin (`/admin/...`) — Executive Governance Console**
   - Platform-wide KPIs, Recharts capacity distribution, User Role Management (`/admin/users`), Event Moderation & Suspension (`/admin/events`), Platform Settings, and Audit Logs (`/admin/analytics`).

---

## Database Schema & Migrations

Relational PostgreSQL schema located in [`supabase/migrations/`](./supabase/migrations/):

- [`001_schema.sql`](./supabase/migrations/001_schema.sql): `profiles`, `events`, `registrations` (`UNIQUE(event_id, participant_id)`), `tickets`, `announcements`, `notifications`, `check_ins` (`UNIQUE(ticket_id)`), `audit_logs`, and `platform_settings`.
- [`002_rls_and_functions.sql`](./supabase/migrations/002_rls_and_functions.sql): Explicit Row Level Security (RLS) policies on every table plus `SECURITY DEFINER` transactional RPCs:
  - `smartflow_register`
  - `smartflow_cancel_registration`
  - `smartflow_verify_checkin`

---

## Installation & Local Setup

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

### Persistent Database Engines (SQLite + Supabase PostgreSQL)

1. **Built-in Persistent SQLite (`data/eventora.db`)**
   - Uses Node's native `node:sqlite` engine with `WAL` mode, foreign keys, unique constraints, and `BEGIN IMMEDIATE` ACID transactions out of the box—persisting all users, events, registrations, tickets, notifications, check-ins, and audit logs across restarts.
   - Initial seeded accounts (password: `Eventora!2026`):
     - **Participant**: `aarav@nit-tech.edu`
     - **Organiser**: `priya@horizonguild.org`
     - **Super Admin**: `admin@eventora.app`

2. **Google OAuth 2.0 Login & Signup**
   - Add `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `NEXT_PUBLIC_APP_URL=http://localhost:3000` in `.env.local`.
   - In Google Cloud Console, add Authorized Redirect URI: `http://localhost:3000/api/auth/google/callback`.
   - Both `/login` (**Continue with Google**) and `/register` (**Sign up with Google as Participant / Organiser**) support Google OAuth 2.0 directly or via Supabase Auth when Supabase is enabled.

3. **Cloud PostgreSQL via Supabase**
   - Copy `.env.example` to `.env.local`:
     ```env
     NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
     NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
     SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
     ```
   - Apply [`001_schema.sql`](./supabase/migrations/001_schema.sql) and [`002_rls_and_functions.sql`](./supabase/migrations/002_rls_and_functions.sql) in your Supabase SQL Editor.
   - Optionally seed initial data:
     ```bash
     npx tsx scripts/seed-supabase.ts
     ```

---

## Testing & Verification

Run the TypeScript check, production build, and automated QA + Security suite:

```bash
npx tsc --noEmit
npm run build
node scripts/qa-security-test.mjs
```

`scripts/qa-security-test.mjs` starts/probes the live server and verifies:
- Participant signup, login, discovery, duplicate-registration blocking, ticket retrieval, cancellation, and automatic FIFO waitlist promotion.
- Organiser event creation (draft + publish), editing, registration approval, CSV export (with formula-injection protection), QR SmartPass check-in, and duplicate/invalid ticket rejection.
- Security boundaries: participant blocked from organiser/admin routes, organiser blocked from editing or checking in another organiser's event, and unauthenticated requests returning `401`.

---

## Future Improvements

- Real transactional email & SMS webhook adapters (Resend / Twilio) triggered by database events.
- Camera-based WebRTC QR scanning directly inside `/organiser/check-in`.
- Multi-organiser co-host permission tables (`event_collaborators`).
