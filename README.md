# IndiGo Price Watch

**IndiGo Price Watch** is a production-oriented, community-driven flight price tracking and historical analytics platform designed initially for **IndiGo (`6E`)**.

Once any user adds a route (e.g., `Hyderabad (HYD) → Patna (PAT)`), the platform discovers all upcoming bookable travel dates exposed by the flight data provider, creates distinct `FlightInstance` records per travel date and full itinerary, and continuously records **immutable** daily fare observations in INR via independent **BullMQ + Redis** background workers.

---

## Architecture Overview

- **Frontend (`frontend/`)**: React 18, Vite, Tailwind CSS v4, Recharts, Lucide Icons.
  - Dark & light themes, responsive desktop/tablet/mobile layout.
  - Pages: Homepage (`/`), Route Dashboard (`/routes/:id`), Route Analytics (`/routes/:id/analytics`), Individual Flight Analytics (`/flights/:id`) with interactive `3D`, `1W`, `1M`, `2M`, `3M`, `6M`, `1Y`, `ALL`, and custom date-range selectors.
- **API Service (`backend/src/server.js`)**: Node.js + Express + Mongoose.
  - Helmet, CORS, rate limiting, MongoDB query operator sanitization, Zod request validation, centralized error handling, and `X-Admin-Key`-protected administrative routes.
- **Independent Worker Service (`backend/src/worker.js`)**: Node.js + BullMQ + Redis (`ioredis`).
  - Runs separately from the Express API server.
  - Three queues: `route-discovery`, `price-collection`, `analytics-update`.
  - Scheduled in `Asia/Kolkata` (IST) via BullMQ job schedulers (`DISCOVERY_CRON`, `COLLECTION_CRON`), plus immediate collection on route creation and startup reconciliation against MongoDB `TrackingJobs`.
  - Protected by Redis distributed locks, deterministic `jobId` deduplication, exponential backoff retries, and MongoDB unique constraints on `PriceObservations`.
- **Database (`MongoDB`)**:
  - `routes`: Unique compound index `{ originCode: 1, destinationCode: 1 }`.
  - `flight_instances`: Unique `{ routeId: 1, instanceKey: 1 }` hashing route, travel date, flight number, departure/arrival times, stops, and full segment itinerary.
  - `price_observations`: Immutable append-only ledger with unique idempotency index `{ flightInstanceId: 1, observationDate: 1, fareType: 1, passengerCount: 1, currency: 1 }`.
  - `tracking_jobs`: Persistent job configuration, run timestamps, failure counts, and durations.

---

## IndiGo (`6E`) Data Source Integration & Compliance

IndiGo operates on the **Navitaire** reservation platform and distributes official live availability and branded fares through **authorized B2B/partner channels**:
1. **IATA NDC / GDS Aggregators**: Amadeus Travel Platform (NDC 21.3) or Travelport Universal API.
2. **Direct IndiGo Partner / Agent Integration**: Requires IATA/TIDS accreditation and onboarding via IndiGo's Travel Partner channels.

IndiGo's consumer website does not offer an open unauthenticated public API and enforces anti-bot protections. Accordingly:
- This codebase **never scrapes consumer pages or bypasses CAPTCHA/anti-bot controls**.
- All airline data access is isolated behind [`FlightDataProvider`](backend/src/providers/flightData/FlightDataProvider.js).
- [`IndigoProvider`](backend/src/providers/flightData/IndigoProvider.js) defines the authorized partner adapter boundary and fails safely (`503 PROVIDER_NOT_CONFIGURED`) if partner credentials are absent.
- [`MockFlightProvider`](backend/src/providers/flightData/MockFlightProvider.js) provides deterministic, realistic multi-date nonstop and connecting IndiGo itineraries for development and automated tests, explicitly labeled **`MOCK_PROVIDER` / Simulated Dev Feed** across both API responses and UI badges.
- Historical prices are **never fabricated** before `trackingStartedAt`.

---

## Environment Variables

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `5000` | Express API port |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/indigo_price_watch` | MongoDB connection string |
| `REDIS_URL` | `redis://127.0.0.1:6379` | Redis connection string for BullMQ |
| `CORS_ORIGIN` | `http://localhost:5173` | Allowed frontend origin(s), comma-separated |
| `ADMIN_API_KEY` | — | Secret key for `/api/admin/*` (`X-Admin-Key` header) |
| `TIMEZONE` | `Asia/Kolkata` | Scheduler timezone (IST) |
| `DISCOVERY_CRON` | `30 5 * * *` | Daily route discovery sweep cron |
| `COLLECTION_CRON` | `0 6 * * *` | Daily price collection sweep cron |
| `WORKER_CONCURRENCY` | `3` | Max concurrent jobs per BullMQ worker |
| `DISCOVERY_HORIZON_DAYS` | `60` | Configurable upcoming travel-date horizon |
| `FLIGHT_DATA_PROVIDER` | `mock` | `mock` or `indigo` (requires partner credentials) |
| `INDIGO_PARTNER_API_URL` | — | Authorized NDC/Partner endpoint URL |
| `INDIGO_PARTNER_API_KEY` | — | Authorized partner API key |
| `INDIGO_PARTNER_CLIENT_ID` | — | Authorized partner client ID |

---

## Local Development

### Option A: Full Stack with Docker Compose (Recommended)
Starts MongoDB, Redis, Express API, independent BullMQ Worker, and Nginx-served Frontend:

```bash
cp .env.example .env
docker compose up --build
```

- Frontend UI: `http://localhost:3000`
- Backend API: `http://localhost:5000/api/health`

### Option B: Manual Local Processes
Prerequisites: Node.js 20+, MongoDB, and Redis.

```bash
# 1. Backend API
cd backend
cp .env.example .env
npm install
npm run dev

# 2. Independent Background Worker (separate terminal, requires Redis)
cd backend
npm run dev:worker

# 3. Frontend (separate terminal)
cd frontend
cp .env.example .env
npm install
npm run dev
```

*(Note: If running locally without Redis, you can trigger a one-shot collection sweep against MongoDB using `node src/scripts/runCollectionOnce.js` inside `backend/`.)*

---

## Running Automated Tests

Backend tests use **Jest**, **Supertest**, and **mongodb-memory-server** (no external live airline calls or local Redis required):

```bash
cd backend
npm test
```

Frontend production build verification:

```bash
cd frontend
npm run build
```

---

## Production Deployment Guide

1. **Database (MongoDB Atlas)**: Create a cluster, obtain the `MONGODB_URI`, and allow IP access from your Render services.
2. **Queue (Managed Redis — Upstash / Render Key Value / Redis Cloud)**: Obtain the TLS `REDIS_URL`.
3. **Backend API (Render Web Service)**:
   - Root directory: `backend`
   - Build command: `npm ci --omit=dev`
   - Start command: `npm start`
   - Set all backend environment variables (`MONGODB_URI`, `REDIS_URL`, `CORS_ORIGIN`, `ADMIN_API_KEY`, etc.).
4. **Background Worker (Separate Render Background Worker Service)**:
   - Root directory: `backend`
   - Build command: `npm ci --omit=dev`
   - Start command: `npm run worker`
   - Must run as an independent worker service (not inside the Express web service) so daily IST cron schedules and retries stay persistent.
5. **Frontend (Vercel)**:
   - Root directory: `frontend`
   - Build command: `npm run build`
   - Output directory: `dist`
   - Set `VITE_API_BASE_URL=https://<your-render-api-domain>/api`

