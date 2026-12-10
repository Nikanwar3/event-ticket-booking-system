# 🎟️ Event Ticket Booking System

A full-stack event ticket booking platform built as a TDD kata: users can browse,
search and book tickets for events; admins can manage the event catalogue. Built
with a strict Red → Green → Refactor workflow on the backend, and a responsive
React/Tailwind frontend on top.

- **Backend:** Node.js, TypeScript, Express, Prisma ORM on SQLite, JWT auth, Jest + Supertest
- **Frontend:** React, TypeScript, Vite, Tailwind CSS, React Router, Axios

## Table of contents

- [Features](#features)
- [Project structure](#project-structure)
- [Business rules enforced](#business-rules-enforced)
- [Getting started](#getting-started)
- [API reference](#api-reference)
- [Screenshots](#screenshots)
- [Test report](#test-report)
- [My AI Usage](#my-ai-usage)

## Features

- JWT-based registration/login, with an optional admin role at signup (for kata
  convenience — in a real product, admin accounts would be provisioned out-of-band).
- Event catalogue: create, update, delete (admin-only), list upcoming events, and
  search by name, venue, category, date range and price range.
- Ticket booking with seat-count enforcement, booking history, and cancellation
  with seat restoration — all protected by auth and ownership checks.
- Admin "add seats" endpoint to top up capacity on an existing event.
- A responsive single-page frontend: event dashboard with live search/filter, a
  booking modal, a "My Bookings" page with cancel, and an admin management console.

## Project structure

```
event-ticket-booking-system/
├── backend/            # Express + TypeScript API
│   ├── src/
│   │   ├── routes/         # auth, events, bookings routers
│   │   ├── controllers/    # thin HTTP layer
│   │   ├── services/       # business logic + Prisma queries
│   │   ├── middleware/     # requireAuth / requireAdmin, error handler
│   │   └── utils/          # JWT helpers, typed AppError hierarchy, constants
│   ├── prisma/schema.prisma
│   └── tests/
│       ├── unit/            # middleware unit tests
│       ├── integration/     # Supertest end-to-end route tests
│       └── helpers/         # DB reset, auth, and event-data factories
├── frontend/            # React + Vite + Tailwind SPA
│   └── src/
│       ├── api/             # typed Axios client per resource
│       ├── context/         # AuthContext (JWT session)
│       ├── components/      # Navbar, EventCard, BookingModal, route guards
│       └── pages/           # Login, Register, Dashboard, MyBookings, Admin
├── screenshots/         # App screenshots (see below)
├── docs/TEST_REPORT.md  # Full backend test + coverage output
└── prompts/             # Raw Claude Code session transcript (AI usage requirement)
```

## Business rules enforced

These are implemented in `backend/src/services/*.ts` and covered by tests in
`backend/tests/`:

- **Unique event code** — creating or updating an event with a code already in
  use by another event is rejected with `409 Conflict`.
- **Ticket count validation** — `tickets` must be a whole number ≥ 1 and cannot
  exceed `seatsAvailable`; invalid requests are rejected (`400`) and seats are
  left unchanged.
- **No booking/cancelling past events** — an event whose `dateTime` has already
  passed cannot be booked, and a booking can't be cancelled once its event has
  started.
- **Booking record** — every booking stores the user, event, ticket count,
  `totalPrice` (price at time of booking × tickets), `bookedAt`, and a
  `CONFIRMED`/`CANCELLED` status.
- **Cancellation** — only the booking's owner can cancel it, cancelling restores
  the tickets to `seatsAvailable`, and a booking cannot be cancelled twice.

## Getting started

### Prerequisites

- Node.js 20+ and npm
- No external database server needed — the app uses SQLite (a real, file-based
  database, not an in-memory store), managed via Prisma migrations.

### Backend

```bash
cd backend
npm install
cp .env.example .env          # defaults work out of the box
npx prisma generate
npx prisma migrate deploy      # creates backend/prisma/dev.db and applies the schema
npm run dev                    # starts the API on http://localhost:4000
```

Run the test suite (spins up a separate SQLite file at `backend/prisma/tests/test.db`):

```bash
npm test                 # runs once
npm run test:watch       # watch mode
npm test -- --coverage   # with coverage report
```

### Frontend

```bash
cd frontend
npm install
cp .env.example .env     # points VITE_API_BASE_URL at http://localhost:4000/api
npm run dev               # starts the SPA on http://localhost:5173
```

Open `http://localhost:5173`, register an account (check "Register as an event
admin" to manage events), and start booking.

## API reference

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | — | Register a user (`name`, `email`, `password`, optional `role`) |
| POST | `/api/auth/login` | — | Log in, returns `{ user, token }` |
| GET | `/api/events` | user | List upcoming events |
| GET | `/api/events/search` | user | Filter by `name`, `venue`, `category`, `dateFrom`/`dateTo`, `minPrice`/`maxPrice` |
| POST | `/api/events` | admin | Create an event |
| PUT | `/api/events/:id` | admin | Update an event |
| DELETE | `/api/events/:id` | admin | Delete an event |
| POST | `/api/events/:id/book` | user | Book tickets: `{ "tickets": 2 }` |
| POST | `/api/events/:id/add-seats` | admin | Add capacity: `{ "seats": 50 }` |
| GET | `/api/bookings/me` | user | List the caller's bookings |
| POST | `/api/bookings/:id/cancel` | user (owner) | Cancel a booking |

Protected routes expect `Authorization: Bearer <token>`.

## Screenshots

| Login | Register |
|---|---|
| ![Login](screenshots/01-login.png) | ![Register](screenshots/02-register.png) |

| Dashboard (search/filter) | Booking modal |
|---|---|
| ![Dashboard](screenshots/03-dashboard.png) | ![Booking modal](screenshots/04-booking-modal.png) |

| My Bookings | My Bookings (cancelled) |
|---|---|
| ![My Bookings](screenshots/05-my-bookings.png) | ![Cancelled booking](screenshots/05b-my-bookings-cancelled.png) |

| Admin: manage events | Admin: add seats |
|---|---|
| ![Admin events](screenshots/06-admin-events.png) | ![Add seats](screenshots/07-admin-add-seats.png) |

These were captured by scripting a real browser (headless Chrome via Playwright)
through the full golden path against the running app — register as admin, create
events, register as a user, search, book, cancel, and add seats as admin — with
zero console errors during the run.

## Test report

**55/55 backend tests passing**, 94.3% statement coverage. Full output (including
per-file coverage) is in [`docs/TEST_REPORT.md`](docs/TEST_REPORT.md). Summary:

```
Test Suites: 4 passed, 4 total
Tests:       55 passed, 55 total

PASS tests/unit/middleware/auth.test.ts     (6 tests)
PASS tests/integration/auth.test.ts         (10 tests)
PASS tests/integration/events.test.ts       (22 tests)
PASS tests/integration/bookings.test.ts     (17 tests)
```

The git history shows the Red → Green → Refactor cycle explicitly: each feature
has a `test:` commit that adds a failing test suite, followed by a `feat:` commit
that makes it pass, with a `refactor:` commit cleaning up the events service once
the booking/cancellation logic was in place.

## My AI Usage

**Tool used:** Claude Code (Anthropic's CLI agent), model `claude-sonnet-5`. The
complete, unedited session transcript is in [`prompts/claude-code-session-01.jsonl`](prompts/claude-code-session-01.jsonl)
(personal info redacted per the assessment's instructions — see `prompts/README.md`).
Every commit in this repository's history carries a `Co-authored-by: Claude` trailer.

**How I used it:**

- **Scaffolding.** Claude Code generated the initial backend skeleton (Express app
  factory, `tsconfig.json`, Jest config, Prisma schema) and the Vite/React/Tailwind
  frontend scaffold, which I then reviewed — e.g. I had it switch the Prisma schema
  from enums to plain strings after discovering SQLite doesn't support native
  Prisma enums, and fixed a stray generated test-database file that got committed
  by mistake.
- **Writing tests first.** For each feature (auth, event CRUD/search, booking,
  cancellation), I had Claude Code draft the Supertest test suite directly from
  the kata's written business rules before any implementation existed, confirmed
  each suite actually failed for the right reason (missing routes, not a typo),
  then committed that red state before writing any implementation.
- **Implementing to green.** Claude Code wrote the service/controller/route layer
  to satisfy the tests, and I verified pass/fail status after each change rather
  than trusting the diff — one iteration needed a tweak because a test asserted a
  specific error-message substring (`/past/i`) that the first implementation's
  wording didn't match.
- **Refactoring.** After the booking logic was green, Claude Code proposed and
  applied a cleanup pass on `events.service.ts` — replacing an `as never` type
  cast with a proper type guard, and extracting duplicated per-field update logic
  and date/price range-building into small helpers — then re-ran the full suite
  to confirm no behavior changed.
- **Frontend build + verification.** Claude Code generated each page/component
  against the backend's existing API contract, then I had it actually run both
  dev servers and drive the app with a scripted headless browser (Playwright)
  through the full user journey — register, create events, book, cancel, add
  seats — to catch real integration bugs (a few Playwright locator/selector
  issues surfaced in the process) and to generate the README screenshots, rather
  than relying on "it should work" from reading the code.
- **Documentation.** This README, the test report, and the AI-usage section were
  drafted by Claude Code and reviewed/edited by me.

**Reflection:** The main value was speed on mechanical, well-specified work — test
scaffolding, CRUD boilerplate, and the repetitive parts of a React admin UI — which
freed up time to focus on the business-rule edge cases (e.g. "a booking can't be
cancelled twice," "seats must be restored on cancel but not on a rejected
over-booking request") that actually required judgment. The parts where I had to
intervene most were catching things that *looked* plausible but weren't quite
right yet: an SQLite/Prisma enum incompatibility the generated schema didn't
account for, a test assertion and error message that didn't quite agree on
wording, and a stray generated file that almost got committed. None of these were
subtle — they surfaced immediately on actually running the tests or the app — which
reinforced that "run it and look" stayed the deciding step throughout, not "read
the diff and assume."
