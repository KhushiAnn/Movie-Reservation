<div align="center">

# 🎬 CineReserve

### A full-stack movie reservation system, built to survive Black Friday-level seat-grabbing without ever double-booking a chair.

[![Java](https://img.shields.io/badge/Java-17-ED8B00?logo=openjdk&logoColor=white)](#)
[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.3-6DB33F?logo=spring&logoColor=white)](#)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)](#)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](#)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)](#)
[![Redis](https://img.shields.io/badge/Redis-7-DC382D?logo=redis&logoColor=white)](#)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)](#)
[![License](https://img.shields.io/badge/License-MIT-lightgrey)](#-license)

*Browse movies → pick a theatre → watch seats fill up live → pay → get an email. No seat is ever sold twice.*

[Features](#-features) • [Architecture](#-architecture) • [Getting Started](#-getting-started) • [API](#-api-overview) • [Roadmap](#-roadmap--further-improvements)

</div>

---

## 📖 About

CineReserve is a movie ticket booking platform built end-to-end — real authentication, real payments, real-time collaboration, and a database design that makes double-booking a seat *structurally impossible*, not just "handled in code."

It started as a portfolio project to prove out one hard problem — **concurrency-safe seat reservation** — and grew into a full product: live seat updates over WebSocket, a "Watch Squad" feature for picking seats with friends in real time, a generated-art poster system, light/dark theming, and a proper admin console.

> **Why this project exists:** ticket-booking systems look simple until two people click the same seat at the same millisecond. This repo is a working answer to that problem, plus everything around it needed to make it a real, usable app.

---

## ✨ Features

### 🎟️ Core booking
- Browse, search, and filter movies by keyword, genre, and date
- Two ways to book: **movie-first** (pick a film → theatre → showtime) or **theatre-first** (pick a venue → see what's playing there)
- Interactive seat map with live availability, VIP seating, and satisfying micro-interactions (shake feedback on unavailable seats, live "N seats selected" counter)
- **Zero-double-booking guarantee**, enforced at the database level (see [Architecture](#-architecture))
- Time-limited seat holds that auto-expire and release back to the pool

### 💳 Payments
- Real Razorpay integration (Orders API + Checkout + webhook confirmation)
- Payment confirmation **only** ever comes from Razorpay's server-to-server webhook — never a trusted frontend redirect
- Automatic seat release if payment fails

### ⚡ Real-time
- Live seat-map updates over WebSocket/STOMP — watch a seat flip from available → held → booked in front of you, from another browser
- **Watch Squad**: share a link, and everyone who joins sees each other's live cursor hovering the seat map (Figma-style), plus a mini chat — pick seats with friends together, in real time

### 👤 Accounts & engagement
- JWT authentication, role-based access (user/admin)
- Favorites/wishlist, HTML email confirmations after booking
- Procedurally generated movie poster art (deterministic per-title gradients + typography — no stock photos, no copyright issues for a demo catalog)
- Full light/dark theme, toggled and persisted

### 🛠️ Admin console
- Manage movies (with rich metadata: cast, director, certification, rating, trailer), theatres, rooms, seat layouts, and showtimes — all from the UI, no database access needed day-to-day

---

## 🏗️ Architecture

### System overview

```mermaid
flowchart TB
    subgraph Client["🖥️ Browser"]
        UI["React + TypeScript SPA<br/>(Vite, Tailwind, React Router)"]
    end

    subgraph Backend["☕ Spring Boot Backend"]
        API["REST API<br/>(Spring Web + Security)"]
        WS["WebSocket / STOMP<br/>(seat updates, Watch Squad)"]
        SVC["Service Layer<br/>(transactional business logic)"]
        JOBS["Scheduled Jobs<br/>(hold expiry, showtime expiry)"]
    end

    subgraph Data["💾 Data Layer"]
        PG[("PostgreSQL<br/>source of truth")]
        REDIS[("Redis<br/>fast hold-TTL UX layer")]
    end

    subgraph External["🌐 External Services"]
        RZP["Razorpay<br/>(payments)"]
        MAIL["SMTP / Mailtrap<br/>(confirmation emails)"]
    end

    UI -- "HTTPS / JSON" --> API
    UI <-- "live seat & squad events" --> WS
    API --> SVC
    WS --> SVC
    SVC --> PG
    SVC -. "auxiliary TTL, not correctness-critical" .-> REDIS
    JOBS --> PG
    SVC -- "create order" --> RZP
    RZP -- "webhook: payment confirmed" --> API
    SVC -- "async, fire-and-forget" --> MAIL

    style PG fill:#4169E1,color:#fff
    style REDIS fill:#DC382D,color:#fff
    style RZP fill:#0C2451,color:#fff
```

**Why this shape works:**
- **PostgreSQL is the only source of truth.** Redis speeds up the UX (fast TTL checks) but every correctness-critical decision — did this hold succeed, has it expired — is checked against Postgres. If Redis goes down, booking still works correctly.
- **WebSocket is a UX layer, not a correctness mechanism.** Every hold attempt still goes through the real REST API and the DB's constraints. A missed WebSocket message can make the seat map look briefly stale to *other* viewers — it can never cause an actual double-booking.
- **Razorpay's webhook, not the frontend, confirms payment.** A user closing their browser mid-payment can never leave a reservation in a broken state, because the frontend's opinion of "did it work" is never trusted.

### The hard problem: preventing double-booking

This is the one thing the whole project is really built around.

```mermaid
sequenceDiagram
    participant A as User A
    participant B as User B
    participant API as Reservation API
    participant DB as PostgreSQL

    Note over DB: reservation_seats has a PARTIAL UNIQUE INDEX<br/>on (showtime_id, seat_id) WHERE status IN ('HELD','CONFIRMED')

    par Simultaneous requests
        A->>API: POST /reservations/hold (seat F12)
        B->>API: POST /reservations/hold (seat F12)
    end

    API->>DB: INSERT reservation_seat (A, F12, HELD)
    API->>DB: INSERT reservation_seat (B, F12, HELD)

    DB-->>API: ✅ A's insert succeeds
    DB-->>API: ❌ B's insert violates unique index

    API-->>A: 201 Created — seat held
    API-->>B: 409 Conflict — seat no longer available

    Note over A,B: No application-level locking, no "check then insert"<br/>race window. The database itself refuses the second row.
```

The database constraint — not a service-layer check, not a lock, not an `if` statement — is what makes this safe under real concurrent load. Everything else (Redis TTLs, the scheduled expiry job, WebSocket broadcasts) exists to make the *experience* around that guarantee good, not to provide the guarantee itself.

### End-to-end booking flow

```mermaid
flowchart LR
    A["🔍 Browse<br/>movies"] --> B["🎭 Pick theatre<br/>& showtime"]
    B --> C["💺 Select<br/>seats"]
    C --> D{"Hold<br/>succeeds?"}
    D -- No, seat taken --> C
    D -- Yes --> E["⏱️ Seats held<br/>(time-limited)"]
    E --> F["💳 Pay via<br/>Razorpay"]
    F --> G["🔔 Webhook<br/>confirms payment"]
    G --> H["✅ Reservation<br/>CONFIRMED"]
    H --> I["📧 Confirmation<br/>email sent"]
    E -. "hold expires<br/>before payment" .-> J["🔓 Seats auto-released"]

    style D fill:#ffb3ad,color:#000
    style H fill:#71b280,color:#000
    style J fill:#efc200,color:#000
```

### Entity relationships (simplified)

```mermaid
erDiagram
    USER ||--o{ RESERVATION : makes
    USER ||--o{ FAVORITE : saves
    MOVIE ||--o{ SHOWTIME : "screened as"
    MOVIE ||--o{ FAVORITE : "favorited via"
    THEATER ||--o{ ROOM : contains
    ROOM ||--o{ SEAT : contains
    ROOM ||--o{ SHOWTIME : hosts
    SHOWTIME ||--o{ RESERVATION : "booked via"
    RESERVATION ||--o{ RESERVATION_SEAT : includes
    SEAT ||--o{ RESERVATION_SEAT : "reserved as"
    RESERVATION ||--o| PAYMENT : "paid via"

    RESERVATION_SEAT {
        bigint showtime_id FK
        bigint seat_id FK
        string status
    }
```

*(`RESERVATION_SEAT` is where the double-booking-prevention constraint lives: a partial unique index on `(showtime_id, seat_id)` scoped to `HELD`/`CONFIRMED` rows.)*

---

## 🧰 Tech Stack

<table>
<tr>
<td valign="top" width="50%">

**Backend**
- Java 17 · Spring Boot 3.3
- Spring Web, Spring Data JPA (Hibernate)
- Spring Security + JWT (stateless)
- Spring WebSocket + STOMP
- PostgreSQL 16 (source of truth)
- Redis 7 (auxiliary hold-TTL)
- Flyway (versioned migrations)
- Razorpay Java SDK
- Spring Mail (async HTML emails)
- Lombok, springdoc-openapi

</td>
<td valign="top" width="50%">

**Frontend**
- React 18 + TypeScript · Vite
- Tailwind CSS (CSS-variable theming)
- React Router
- `@stomp/stompjs` (WebSocket client)
- Context API (auth, favorites, theme)
- Razorpay Checkout.js

**Infra**
- Docker + Docker Compose
- `.env`-based configuration

</td>
</tr>
</table>

---

## 📁 Project Structure

```
movie-reservation-system/
├── backend/
│   └── src/main/java/com/moviereservation/
│       ├── user/            → auth, registration, JWT
│       ├── movie/            → browse/search + admin CRUD
│       ├── theater/           → theatres, rooms, seat generation
│       ├── showtime/          → scheduling, overlap prevention
│       ├── reservation/       → the hard part: holds, confirm, cancel, expiry
│       ├── payment/            → Razorpay orders + webhook
│       ├── favorite/           → wishlist
│       ├── notification/       → async confirmation emails
│       ├── realtime/            → WebSocket seat broadcasts + Watch Squad relay
│       ├── security/            → JWT filter, Spring Security config
│       └── common/               → shared exceptions, error handling
│   └── src/main/resources/
│       └── db/migration/          → Flyway migrations (V1 → V10+)
├── frontend/
│   └── src/
│       ├── pages/            → one file per route
│       ├── components/        → layout, seats, movies, admin, squad
│       ├── context/             → auth, favorites, theme
│       ├── api/                  → typed fetch wrappers per domain
│       └── lib/                    → apiClient, WebSocket hooks
├── docker-compose.yml
└── .env.example
```

---

## 🚀 Getting Started

### Prerequisites
- Docker Desktop
- Node.js 18+ and npm
- (Optional, for running the backend outside Docker) Java 17 + Maven

### 1. Clone and configure

```bash
git clone <your-repo-url>
cd movie-reservation-system
cp .env.example .env
```

Open `.env` and fill in:
- **Razorpay** test keys → [dashboard.razorpay.com/app/keys](https://dashboard.razorpay.com/app/keys) (toggle Test Mode)
- **Mailtrap** SMTP credentials → [mailtrap.io](https://mailtrap.io) (free sandbox inbox — nothing gets *actually* emailed out during dev)

Everything else has sensible local-dev defaults.

### 2. Start the database and cache

```bash
docker compose up -d postgres redis
```

### 3. Run the backend

```bash
cd backend
mvn clean spring-boot:run
```

Flyway migrates the schema and seeds a starter catalog automatically. Watch the logs for `Migrating schema "public" to version "10 - ..."` — once that's clean, the API is live at `http://localhost:8080`.

### 4. Run the frontend

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173**.

### 5. Become an admin (optional)

There's no self-service admin signup, by design. Register a normal account, then:

```bash
docker exec -it movie-reservation-postgres psql -U movie_user -d movie_reservation \
  -c "UPDATE users SET role = 'ADMIN' WHERE email = 'you@example.com';"
```

**Log out and log back in** (your existing token still says `USER` until you get a fresh one), then open the **Admin Console** from your profile menu.

---

## 📸 Screenshots

> Add your own screenshots here once you've got it running locally — drop image files into `docs/screenshots/` and reference them below. A few worth capturing:

| Home / Browse | Seat Selection | Watch Squad |
|---|---|---|
| ![Home](docs/screenshots/home.png) | ![Seats](docs/screenshots/seats.png) | ![Squad](docs/screenshots/squad.png) |

| Checkout | Admin Console | Dark / Light Theme |
|---|---|---|
| ![Checkout](docs/screenshots/checkout.png) | ![Admin](docs/screenshots/admin.png) | ![Theme](docs/screenshots/theme.png) |

---

## 🔌 API Overview

<details>
<summary><strong>Auth</strong> — <code>/api/auth</code></summary>

| Method | Endpoint | Auth |
|---|---|---|
| POST | `/register` | Public |
| POST | `/login` | Public |
| GET | `/me` | Required |

</details>

<details>
<summary><strong>Movies</strong> — <code>/api/movies</code></summary>

| Method | Endpoint | Auth |
|---|---|---|
| GET | `/api/movies` | Public |
| GET | `/api/movies/{id}` | Public |
| GET | `/api/movies/{movieId}/showtimes` | Public |
| POST/PUT/DELETE | `/api/admin/movies/**` | Admin |

</details>

<details>
<summary><strong>Theaters, rooms & seats</strong> — <code>/api/theaters</code></summary>

| Method | Endpoint | Auth |
|---|---|---|
| GET | `/api/theaters`, `/{id}`, `/{id}/rooms`, `/{id}/showtimes` | Public |
| POST/PUT/DELETE | `/api/admin/theaters/**` (theatres, rooms, seat generation) | Admin |

</details>

<details>
<summary><strong>Showtimes</strong> — <code>/api/admin/showtimes</code></summary>

| Method | Endpoint | Auth |
|---|---|---|
| GET | `/api/showtimes/{id}/seat-map` | Public |
| POST/PUT/DELETE | `/api/admin/showtimes/**` | Admin |

</details>

<details>
<summary><strong>Reservations</strong> — <code>/api/reservations</code></summary>

| Method | Endpoint | Auth |
|---|---|---|
| POST | `/hold` | Required |
| GET | `/` , `/{id}` | Required (owner) |
| POST | `/{id}/confirm` *(temporary manual path — real confirmation is via webhook)* | Required (owner) |
| DELETE | `/{id}` | Required (owner) |

</details>

<details>
<summary><strong>Payments</strong></summary>

| Method | Endpoint | Auth |
|---|---|---|
| POST | `/api/reservations/{id}/payment-order` | Required |
| POST | `/webhooks/razorpay` | Signature-verified, not JWT |

</details>

<details>
<summary><strong>Favorites</strong> — <code>/api/favorites</code></summary>

| Method | Endpoint | Auth |
|---|---|---|
| GET | `/api/favorites`, `/api/favorites/ids` | Required |
| POST | `/api/movies/{id}/favorite` | Required |

</details>

<details>
<summary><strong>Real-time (WebSocket)</strong> — <code>/ws</code></summary>

| Channel | Direction | Purpose |
|---|---|---|
| `/topic/showtimes/{id}/seats` | Server → Client | Live seat status broadcasts |
| `/topic/squad/{roomId}/presence` \| `/cursor` \| `/chat` | Client ↔ Client relay | Watch Squad |

</details>

---

## 🗺️ Roadmap / Further Improvements

- [ ] **Broader test coverage** — expand beyond the concurrency-focused integration test into a full suite (unit + integration) and CI pipeline
- [ ] **Deployment** — free-tier deploy targets (Render/Railway/Fly.io for the backend, Vercel/Netlify for the frontend, Neon/Supabase for Postgres, Upstash for Redis)
- [ ] **Refund handling** — cancelling a *paid* reservation currently just marks it cancelled; a real refund flow through Razorpay's Refunds API would close the loop
- [ ] **VIP/dynamic pricing** — pricing is currently flat per showtime; per-seat-type surcharges (VIP, accessible) would be a natural next step
- [ ] **Real review system** — the current `rating` field is admin-set editorial data, not aggregated from real user reviews
- [ ] **Refresh tokens** — access tokens currently just expire after an hour with no refresh flow
- [ ] **Admin-invite flow** — promoting a user to admin is currently a manual DB update; a proper invite/approval flow would be needed for any real deployment
- [ ] **Accessible seating generation** — seat generation currently only auto-assigns STANDARD/VIP; ACCESSIBLE seats are a manual edit
- [ ] **Mobile app** — the footer deliberately has no "download our app" section, because there isn't one yet

---

## 🤝 Contributing

This started as a solo learning/portfolio project, but issues and PRs are welcome — especially around the roadmap items above.

## 📄 License

MIT — see [`LICENSE`](LICENSE).

## 🙏 Acknowledgments

- [Razorpay](https://razorpay.com) for a genuinely pleasant free test-mode payment integration
- [Mailtrap](https://mailtrap.io) for safe email testing
- Seed-data trailer placeholder: Blender Foundation's *Big Buck Bunny* (CC BY 3.0)

---

<div align="center">

*Built as a portfolio project. Not a real cinema — but every line of booking logic behaves like one.*

</div>
