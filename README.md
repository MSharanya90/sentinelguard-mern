# SentinelGuard

SentinelGuard is a MERN API security and health triage dashboard. Register API endpoints, run safe reachability and security-header probes, and triage findings in one workspace.

## Stack and structure

```text
server/
  config/       MongoDB connection
  controllers/  Endpoint, finding, and summary logic
  middleware/   Async handling, validation, and JSON errors
  models/       Mongoose Endpoint and Finding schemas
  routes/       REST API routes
  services/     Safe outbound endpoint probes
  test/         Node test-runner tests
client/
  src/          React dashboard and responsive styles
```

The backend uses Express, Mongoose, dotenv, and cors. The frontend is React built with Vite.

## Run locally

1. Install Node.js (18 or newer) and run `npm install --prefix server` and `npm install --prefix client`.
2. Copy `server/.env.example` to `server/.env` and set `MONGO_URI` to a MongoDB database you can access. `PORT` defaults to 5000.
3. Start MongoDB, then run `npm --prefix server start`.
4. In another terminal run `npm --prefix client run dev` and open the local Vite URL it prints. Vite proxies `/api` requests to `http://localhost:5000`.

To run the backend checks, use `npm --prefix server test`. To create the production client bundle, use `npm --prefix client run build`.

## API

All responses use `{ "success": true, "data": ... }` on success and a structured `{ "success": false, "error": { "message": ... } }` body on errors.

| Method | Path | Purpose |
| --- | --- | --- |
| GET, POST | `/api/endpoints` | List endpoints (optional `environment`, `search`) or register one |
| GET, PUT, PATCH, DELETE | `/api/endpoints/:id` | Read, update, or remove an endpoint |
| POST | `/api/endpoints/:id/probe` | Check reachability, latency, and security headers |
| GET, POST | `/api/findings` | List findings (optional `severity`, `status`, `endpointId`, `search`) or create one |
| GET, PUT, PATCH, DELETE | `/api/findings/:id` | Read, update, or remove a finding |
| GET | `/api/stats` | Endpoint total, unresolved Critical/High findings, resolution rate, and finding totals |
| GET | `/api/health` | API process health |

Endpoints accept `name`, `baseUrl`, `method`, `environment` (`prod`, `staging`, `dev`), `owner`, and `authType`. Findings accept `endpointId`, `title`, `severity` (`Critical`, `High`, `Medium`, `Low`), `category`, `owaspCategory`, `status` (`Open`, `Investigating`, `Resolved`), and remediation notes.

## Probe safety

Probes accept only credential-free HTTP(S) URLs, resolve and reject private, local, and reserved IP ranges, and pin the selected public IP for the request to prevent DNS rebinding. Redirects are not followed. Each request has a five-second timeout; the probe tries `HEAD` and falls back to `GET` only when `HEAD` is unsupported. It records HTTP status and latency and creates a finding for missing `Strict-Transport-Security`, `X-Content-Type-Options`, or `X-Frame-Options` headers.

## CodeZero activity log

- **Activity 1 — Full-Stack Architecture & Scaffolding:** Added separate Vite client and Express/Mongoose server applications, endpoint/finding schemas, and environment setup.
- **Activity 2 — Endpoint Security Header Probe API:** Added the timed HTTP(S) probe route, private/reserved-address blocking, redirect refusal, pinned DNS resolution, latency/status recording, and missing-header findings.
- **Activity 3 — Input Validation & Centralized Error Middleware:** Added schema and ObjectId validation, query filter validation, and consistent JSON error responses.
- **Activity 4 — React Dashboard & State Synchronization:** Added endpoint registration/probes, metric cards, and finding creation, filtering, triage, and deletion with loading and error feedback.
- **Activity 5 — Edge-Case Debugging & API Test Script:** Added Node test-runner coverage for API validation responses, schemas, and SSRF guardrails; run it with `npm --prefix server test`.
