# EventPulse — Event Ticket Booking System

A full-stack **Event Ticket Booking System** built with **TypeScript, Node.js, Express, MongoDB (Mongoose)** on the backend and **React, Vite, Tailwind CSS** on the frontend, following **Test-Driven Development (Red → Green → Refactor)** and **SOLID** architectural principles.

---

## Architecture & Engineering Highlights

- **Layered SOLID Backend (`backend/src/`):**
  - `routes/` & `controllers/`: HTTP transport, Zod schema validation, and response formatting.
  - `services/`: Pure business logic (`AuthService`, `EventService`, `BookingService`) depending only on repository interfaces (`IUserRepository`, `IEventRepository`, `IBookingRepository`) for Dependency Inversion and fast unit testing.
  - `repositories/`: Mongoose implementations (`MongooseUserRepository`, `MongooseEventRepository`, `MongooseBookingRepository`) enforcing atomic seat updates (`findOneAndUpdate` with `$gte` + `$gt: now` guards) to prevent race-condition overselling and double cancellations.
  - `middleware/`: JWT authentication (`createAuthenticateMiddleware`), role-based authorization (`requireAdmin`), and centralized error mapping (`errorHandler`).
- **Modern React + Tailwind SPA (`frontend/src/`):**
  - Auth flows (`/login`, `/register`) with persistent JWT session context.
  - Upcoming Events Dashboard (`/`) with multi-criteria search & filters (name, venue, category, date range, price range) and interactive booking modal.
  - Book button automatically disabled when an event is sold out or has already started.
  - **My Bookings** (`/bookings`) with status badges and cancellation for confirmed upcoming bookings.
  - **Admin Console** (`/admin`) for creating, editing, deleting events, and adding seats.
- **CI Pipeline (`.github/workflows/ci.yml`):**
  - Automated GitHub Actions workflow running TypeScript checks, backend tests against a real `mongo:7` service container, and frontend tests + production build on every push/PR.

---

## REST API Endpoints

### Auth
- `POST /api/auth/register` — Register a new user account
- `POST /api/auth/login` — Authenticate and receive JWT

### Events (Protected — Bearer JWT)
- `GET /api/events` — List all upcoming events
- `GET /api/events/search` — Search by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice`
- `POST /api/events` — Create an event *(Admin only)*
- `PUT /api/events/:id` — Update event details *(Admin only)*
- `DELETE /api/events/:id` — Delete an event *(Admin only)*
- `POST /api/events/:id/add-seats` — Add seats `{ "seats": 50 }` *(Admin only)*

### Bookings (Protected — Bearer JWT)
- `POST /api/events/:id/book` — Book tickets `{ "tickets": 2 }`
- `GET /api/bookings/me` — List logged-in user's bookings
- `POST /api/bookings/:id/cancel` — Cancel own booking before event start

---

## Local Setup Instructions

### Prerequisites
- Node.js `v20+` (verified with `v22.13.0`)
- A **MongoDB Atlas** cluster (or local MongoDB server — in-memory DB is not used)

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env` with your MongoDB connection strings and JWT secret:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/event_booking?retryWrites=true&w=majority
MONGODB_TEST_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/event_booking_test?retryWrites=true&w=majority
JWT_SECRET=your-long-random-secret
JWT_EXPIRES_IN=1d
CLIENT_ORIGIN=http://localhost:5173
```

Seed sample users & events (optional, recommended for local testing):

```bash
npm run seed
# Demo Admin: admin@eventpulse.dev / Admin@123
# Demo User:  user@eventpulse.dev / User@123
```

Start the backend dev server:

```bash
npm run dev
```

### 2. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173` in your browser.

### 3. Running Tests

```bash
# Backend unit + MongoDB integration tests + coverage
cd backend
npm run typecheck
npm run test:coverage

# Frontend component tests + production build
cd frontend
npm run typecheck
npm test
npm run build
```

See [test-report/test-report.md](./test-report/test-report.md) for the test suite summary.

---

## Screenshots

> Add screenshots of the running application inside `screenshots/` (Dashboard, Search/Filters, Booking Modal, My Bookings, Admin Console) and reference them below before final submission.

- `screenshots/dashboard.png` *(add after starting local/live app)*
- `screenshots/booking-modal.png` *(add after starting local/live app)*
- `screenshots/my-bookings.png` *(add after starting local/live app)*
- `screenshots/admin-console.png` *(add after starting local/live app)*

---

## My AI Usage

### AI Tools Used
- **Google Antigravity (Gemini):** Used as a pair-programming assistant throughout architecture planning, TDD test authoring, backend/frontend implementation, and documentation.

### How AI Was Used
1. **Architecture & Data Integrity Design:** Discussed SOLID layering (`Controller → Service → Repository`), Mongoose atomic seat reservation (`findOneAndUpdate` with `$gte` and `$gt` guards), and price snapshots on booking records.
2. **TDD Workflow (Red → Green → Refactor):** Wrote failing unit tests first for `AuthService`, `authMiddleware`, `EventService`, `BookingService`, and frontend `EventCard` states, verified the Red test run, and then implemented the production code to achieve Green.
3. **Boilerplate & UI Implementation:** Accelerated Express routing, Zod validation schemas, TypeScript interfaces, and Tailwind CSS UI components (`EventsDashboardPage`, `BookingModal`, `MyBookingsPage`, `AdminDashboardPage`).
4. **Debugging:** Used test failures to catch and fix a TypeScript `Error` subclass prototype-chain issue (`new.target.prototype` in `AppError`) and Express v5 `req.params` typing.

### Reflection on AI Impact
Using AI inside a strict Red → Green → Refactor loop kept the development speed high without sacrificing testability or separation of concerns. Reviewing every generated test case and database query forced me to think carefully about edge cases (race conditions on seat counts, past-event cancellation, duplicate event codes, and role-based privilege boundaries) rather than blindly accepting code.

---

## Raw AI Prompts History

Unedited raw AI session exports are stored in [`prompts/`](./prompts/).
