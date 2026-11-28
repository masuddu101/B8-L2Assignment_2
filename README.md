# 🎉 EventHive – Event & Ticket Booking Platform API

A modular REST backend for community events, seat-count based ticket booking and role-based event organisation.

- **Live URL:** `https://b8-l2-assignment-2.vercel.app/`
- **Interview video:** `https://drive.google.com/file/d/1HrFvv6xr8W_W3GZeiBi-THVH2wHogp-3/view?usp=sharing`

## Tech stack

Node.js 22/24 · TypeScript (strict) · Express 5 · PostgreSQL (native `pg` Pool, raw parameterized SQL, no ORM) · bcrypt (10 salt rounds) · jsonwebtoken · Zod

## Architecture

Feature-based layered architecture: **route → controller → service → repository**.

```
src/
├── app.ts / server.ts
├── config/        env.ts, db.ts (Pool + transactions), schema.ts
├── middleware/    auth.middleware.ts, validate.middleware.ts, error.middleware.ts
├── types/         express.d.ts (adds req.user)
├── utils/         AppError, response helper, Zod helpers
└── modules/
    ├── auth/      routes · controller · service · repository · schema
    ├── event/
    └── booking/
```

Highlights
- Every query is parameterized (`$1, $2 …`); dynamic `UPDATE` columns come from a fixed whitelist.
- Booking, cancelling, updating and deleting run in transactions with `SELECT … FOR UPDATE` row locks, so concurrent bookings can never oversell seats.
- `total_price` is computed by PostgreSQL in `NUMERIC` arithmetic (`tickets_booked * price`).
- DB-level `CHECK`, `UNIQUE`, `NOT NULL`, `FOREIGN KEY` (and `ON DELETE CASCADE` for bookings) constraints mirror the application rules.
- Centralized error middleware with a custom `AppError`; Express 5 forwards async errors automatically. No stack traces or SQL errors are ever returned.
- Tables are created automatically on startup (`CREATE TABLE IF NOT EXISTS`); the same SQL is in `schema.sql`.

## Setup

```bash
npm install
cp .env.example .env      # then edit values
npm run dev               # development (tsx watch)
# or
npm run build && npm start
```

### Environment variables (`.env.example`)

```
PORT=5000
DATABASE_URL=postgresql://postgres:password@localhost:5432/eventhive
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d
```

For hosted databases (Neon, Supabase, Render …) use the provider's connection string, e.g. with `?sslmode=require`.

## Authentication

Protected endpoints accept either `Authorization: Bearer <JWT_TOKEN>` or `Authorization: <JWT_TOKEN>`.
JWT payload: `{ "id": <user id>, "role": "<role>" }`. Missing/invalid/expired token → `401`; wrong role → `403`.

## Response format

```json
{ "success": true, "message": "…", "data": {} }
```
```json
{ "success": false, "message": "Validation Error", "errors": [{ "field": "tickets_booked", "message": "Must be at least 1" }] }
```

## API endpoints (base path `/api/v1`)

| # | Method | Path | Access | Success |
|---|--------|------|--------|---------|
| 1 | POST | `/auth/signup` | Public | 201 |
| 2 | POST | `/auth/login` | Public | 200 |
| 3 | POST | `/events` | Organizer | 201 |
| 4 | GET | `/events` , `/events?search=…` | Public | 200 |
| 5 | GET | `/events/:id` | Public | 200 |
| 6 | PATCH | `/events/:id` | Organizer (owner) | 200 |
| 7 | DELETE | `/events/:id` | Organizer (owner) | 200 |
| 8 | POST | `/bookings` | Authenticated | 201 |
| 9 | GET | `/bookings` | Authenticated | 200 |
| 10 | PATCH | `/bookings/:id/cancel` | Authenticated (booking owner) | 200 |

### 1. `POST /auth/signup`
Body: `{ "name", "email", "password", "role"? }` (`role`: `attendee` (default) or `organizer`; password 6–72 chars).
Errors: `400` validation · `409` email already registered.

### 2. `POST /auth/login`
Body: `{ "email", "password" }` → `data: { token, user: { id, name, email, role } }`.
Errors: `400` validation · `401` invalid email or password (same message for both).

### 3. `POST /events` (organizer)
Body: `{ "title", "description", "category", "date", "location", "total_seats", "price" }`.
`organizer_id` comes from the token; `available_seats = total_seats`.
Errors: `400` · `401` · `403`.

### 4. `GET /events?search=`
Case-insensitive partial match (`ILIKE`) on title or description; newest first. Empty result → `200` with `[]`.

### 5. `GET /events/:id`
Event plus `organizer: { id, name, email }`. Errors: `400` invalid id · `404`.

### 6. `PATCH /events/:id` (owner organizer)
Any of `title, description, category, date, location, total_seats, price` (at least one).
If `total_seats` is sent: `available_seats = new_total_seats − confirmed tickets sold` (negative → `400`).
Price changes only affect future bookings.
Errors: `400` · `401` · `403` · `404`.

### 7. `DELETE /events/:id` (owner organizer)
`400` if the event has confirmed bookings; otherwise deleted (cancelled bookings cascade). Returns `data: null`.
Errors: `400` · `401` · `403` · `404`.

### 8. `POST /bookings`
Body: `{ "event_id", "tickets_booked" }`. Rules in order: event exists (`404`) → organizer cannot book own event (`403`) → event date not passed (`400`) → enough seats (`400`) → price calculated, seats decremented, booking inserted as `confirmed`.

### 9. `GET /bookings`
Own bookings only, newest first, each with nested `event: { id, title, date, location }`.

### 10. `PATCH /bookings/:id/cancel`
`404` not found → `403` not yours → `409` already cancelled → `400` event already started → status set to `cancelled` and seats returned to the event.

## Interview video

Questions answered: Question No. 01 and 02 and the answer link is :  `https://drive.google.com/file/d/1HrFvv6xr8W_W3GZeiBi-THVH2wHogp-3/view?usp=sharing`
