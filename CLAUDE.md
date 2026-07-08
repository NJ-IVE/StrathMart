# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

### Backend (run from `backend/`)
```bash
npm run dev      # nodemon server.js — auto-restarts on change
npm start        # node server.js — production
```

### Frontend (run from `frontend/`)
```bash
npm run dev      # Vite dev server on http://localhost:5173
npm run build    # production build → dist/
npm run preview  # serve the dist/ build locally
```

There are no automated tests. All verification has been done manually against the live Railway/Render deployment. The `backend/tests/` directory contains ad-hoc scripts, not a test suite.

---

## Architecture

### Overview
Two completely separate apps — `backend/` (Express API + Socket.io) and `frontend/` (React SPA) — deployed independently: backend on Railway, frontend as a static site on Render.

The frontend talks to the backend exclusively via:
1. **REST** — `frontend/src/services/api.js`, an Axios instance that reads `VITE_API_URL` and auto-attaches the JWT from `localStorage`/`sessionStorage`.
2. **WebSocket** — `frontend/src/services/socket.js`, a Socket.io client that passes the JWT in `socket.handshake.auth.token`.

### Backend

**Entry point:** `server.js` — creates an `http.Server`, attaches Express and Socket.io to the same server, registers all routes under `/api/*`, mounts a static `/uploads` path, and starts with `await testConnection()`.

**Authorization layers (two, chained):**
- `middleware/auth.js` → `authenticateToken` — verifies JWT, attaches `{ id, role }` to `req.user`. Used on every protected route.
- `middleware/requireAdmin.js` → `requireAdmin` — checks `req.user.role === 'admin'`. Chained after `authenticateToken` on every `/api/admin/*` route. The three older admin controller functions (`getPendingApplications`, `approveSeller`, `rejectSeller`) also contain redundant inline role checks — leave those in place as defence-in-depth.

**Login security (two layers, both in-memory):**
- IP rate limit — `express-rate-limit` in `routes/auth.js`, 10 req / 15 min window, on `POST /api/auth/login` only.
- Per-email lockout — `Map`-based (`failedLoginAttempts`) in `controllers/authController.js`, locks after 5 failures for 15 min. Resets on server restart; not shared across instances.

**DB access pattern:** All controllers import `{ pool }` from `config/db.js` (a single `pg.Pool` instance) and issue raw parameterised SQL directly — no ORM. The `pool` is a singleton; do not create additional pools.

**Email:** `config/email.js` exports a raw Nodemailer transporter (Gmail). Controllers `require('../config/email')` inline and call `transporter.sendMail(...).then(...).catch(...)` — always fire-and-forget, never awaited. Follow this pattern for any new email sends.

**File uploads:** Seller ID images go through `middleware/upload.js` (Multer, disk storage → `uploads/`) before being processed in `sellerController`. Listing images go through `middleware/uploadListings.js` (Multer, memory storage) and are streamed to Cloudinary in `listingsController.uploadImagesToCloudinary()`.

**Payments flow:** Daraja config lives in `config/daraja.js`. `paymentsController` handles three distinct M-Pesa flows: buyer STK Push (triggered by buyer), seller deposit STK Push (triggered by admin approval via `adminController.approveSeller` → `paymentsController.initiateDepositPayment`), and B2C disbursement (seller cash-out). Callbacks come in on public routes — no auth middleware on `/api/payments/callback`, `/api/payments/deposit/callback`, `/api/payments/b2c/result`.

### Socket.io (Real-time Chat)

All socket logic is in `sockets/chat.js` (`initializeChatSocket(io)`).

- **Auth:** `io.use(...)` middleware verifies the JWT from `socket.handshake.auth.token` on every connection. `socket.user` is set to `{ id, role }`.
- **Room naming:** `chat_${listingId}_${buyerId}` — deterministic, both buyer and seller join the same room.
- **Events emitted by client:** `join_room`, `send_message`, `send_payment_request`.
- **Events emitted by server:** `room_joined`, `new_message`, `payment_request_received`, `chat_error`.
- Payment requests are stored in `chat_messages` with `message_body = NULL` and a JSONB `message_meta` of `{ type: 'payment_request', offer_amount, offer_status: 'pending' }`.

### Frontend

**Auth state:** `AuthContext` (wraps the whole app in `App.jsx`) stores `{ user, token, role }`. Source of truth is `localStorage`/`sessionStorage` (`strathmart_token`, `strathmart_user`). The `useAuth()` hook reads from this context. `ProtectedRoute` accepts an optional `roles` array — redirects unauthenticated users to `/` and wrong-role users to `/listings`.

**Socket client:** `frontend/src/services/socket.js` holds a singleton socket instance. `useSocket()` hook connects on mount (when a token exists) and disconnects on unmount. On `ChatPage`, the token is refreshed into the socket auth before joining a room — this is intentional to handle token rotation.

**API base URL:** Controlled by `VITE_API_URL` env var. `.env.development` points to `http://localhost:5000`; `.env.production` points to the Railway backend. The `render.yaml` also hardcodes the Railway URL as `VITE_API_URL` for the Render static site build.

### Seller Verification State Machine
A seller account (`sellers` table) progresses through states controlled by two ENUM columns:
- `verification_status`: `pending` → `approved` (or `rejected`)
- `deposit_status`: `unpaid` → `paid`
- `can_publish`: set to `true` only when both approved and deposit paid (or admin bypass)

Admin approval triggers an STK Push for the deposit. If the deposit callback confirms payment, `deposit_status` → `paid` and `can_publish` → `true`. Admin can bypass the deposit step (sets `deposit_status = 'paid'` and `can_publish = true` immediately).

### Database
PostgreSQL, accessed via raw SQL. Key design choices:
- `images` column on `listings` is a JSONB array of Cloudinary URLs.
- `category_params` on `listings` is a JSONB object for category-specific fields.
- `message_meta` on `chat_messages` is JSONB — used for payment request metadata.
- All primary keys are UUIDs (PostgreSQL `uuid` type, default `gen_random_uuid()`).
- `sellers.seller_id` ≠ `users.user_id` — these are separate rows joined through `sellers.user_id`. Many controller functions must resolve from one to the other; use `resolveCallerSellerId(userId)` in `listingsController` as the pattern.

### Live URLs
- Frontend: https://strathmart-frontend.onrender.com
- Backend: https://strathmart-production.up.railway.app
- Health check: `GET https://strathmart-production.up.railway.app/health`
