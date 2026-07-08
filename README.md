# StrathMart

StrathMart is a peer-to-peer student marketplace built exclusively for Strathmore University students. It provides a structured, verified platform for buying and selling second-hand goods on campus — replacing informal channels (WhatsApp groups, noticeboards) with seller identity verification, integrated M-Pesa payments, real-time chat, and an admin oversight layer.

---

## Problem Statement

Strathmore students currently trade through informal channels — WhatsApp groups and physical noticeboards — which provide no seller verification, no integrated payment, and no dispute mechanism. A prior platform, StrathMall, attempted to address this but failed partly because it allowed alumni to register as sellers using expired institutional emails after leaving campus. StrathMart closes these gaps through a three-step seller verification process (student ID review + refundable M-Pesa security deposit), restricted to active student emails, with admin controls for account oversight.

---

## Key Features

- **Three-step seller verification** — application, student ID upload, admin review, and M-Pesa security deposit before a seller can publish listings
- **Refundable M-Pesa security deposit** — STK Push triggered on admin approval; sellers who complete transactions can request disbursement via M-Pesa B2C
- **Real-time chat with in-chat payment requests** — Socket.io messaging between buyer and seller per listing, with the seller able to initiate a payment request directly from the chat
- **M-Pesa Daraja integration** — STK Push (buyer payments and seller deposits), B2C disbursement, and callback handling
- **Ratings system** — buyers and sellers can rate each other after a completed transaction (1–5 stars), tied to verified transaction records
- **Admin dashboard with analytics** — seller application review, listing moderation, and a full analytics page (users by role, listings by status, transactions, revenue, 14-day signup trend)
- **Security hardening** — IP-based rate limiting (10 requests / 15 min) and per-account lockout (5 failed attempts / 15 min) on the login endpoint; `requireAdmin` middleware enforces server-side role checks on all `/api/admin/*` routes
- **Password-change notifications** — fire-and-forget email alert sent to a user's registered address whenever their account password is changed

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19 + Vite 8 + Tailwind CSS 3 + Recharts |
| Backend | Node.js + Express 4 |
| Database | PostgreSQL (hosted on Railway) with JSONB for category params and images |
| Real-time | Socket.io 4 (server + client) |
| Payments | Safaricom Daraja API (STK Push + B2C) — sandbox |
| File uploads / Images | Multer (disk/memory buffer) + Cloudinary |
| Email | Nodemailer + Gmail (fire-and-forget) |
| Auth | JWT (7-day expiry) + bcryptjs |
| Hosting | Render (frontend static site) + Railway (backend + PostgreSQL) |

---

## Live Demo

| Service | URL |
|---|---|
| Frontend | https://strathmart-frontend.onrender.com |
| Backend API | https://strathmart-production.up.railway.app |
| Health check | `GET /health` |

> **Note:** The M-Pesa integration uses Safaricom's sandbox environment. STK Push prompts will only work with Safaricom sandbox test credentials.

---

## Folder Structure

```
StrathMart/
├── backend/
│   ├── config/          # DB pool, Cloudinary, Daraja, email transporter
│   ├── controllers/     # Business logic (auth, listings, chat, payments, ratings, users, admin, seller)
│   ├── middleware/       # authenticateToken, requireAdmin, Multer upload handlers
│   ├── routes/          # Express routers (auth, seller, listings, chat, payments, ratings, users, admin)
│   ├── sockets/         # Socket.io event handlers (chat.js)
│   ├── tests/           # Ad-hoc manual test scripts
│   ├── uploads/         # Temporary local store for seller ID images
│   ├── .env.example     # Environment variable template (no secrets)
│   ├── package.json
│   └── server.js        # Entry point — Express + Socket.io server
├── frontend/
│   ├── public/
│   └── src/
│       ├── assets/
│       ├── components/  # Navbar, ProtectedRoute, SellerApplicationCard, etc.
│       ├── context/     # AuthContext (JWT state, login/logout)
│       ├── hooks/       # useAuth, useSocket
│       ├── pages/       # All route-level page components
│       └── services/    # api.js (Axios instance), socket.js (Socket.io singleton)
├── render.yaml          # Render deployment config (frontend static site)
└── README.md
```

---

## Getting Started

### Prerequisites

- Node.js v18+
- npm v9+
- PostgreSQL 14+ (or a Railway PostgreSQL instance)

### Clone

```bash
git clone https://github.com/NJ-IVE/StrathMart.git
cd StrathMart
```

### Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# Fill in all values in .env (see Environment Variables below)
npm run dev        # development — nodemon auto-restart
# or
npm start          # production
```

### Frontend Setup

```bash
cd frontend
npm install
npm run dev        # Vite dev server → http://localhost:5173
# or
npm run build      # production build → dist/
```

The frontend reads `VITE_API_URL` from `.env.development` (defaults to `http://localhost:5000`) and `.env.production` for the deployed backend URL.

---

## Environment Variables

Copy `backend/.env.example` to `backend/.env` and populate every value. **Never commit `.env`.**

| Group | Variable | Description |
|---|---|---|
| **Database** | `DATABASE_URL` | PostgreSQL connection string |
| **Server** | `PORT` | Port the Express server listens on (default 5000) |
| **Auth** | `JWT_SECRET` | Secret key used to sign JWTs |
| **Auth** | `ADMIN_PASSWORD` | Initial password for the seeded admin account |
| **M-Pesa** | `MPESA_CONSUMER_KEY` | Daraja app consumer key |
| **M-Pesa** | `MPESA_CONSUMER_SECRET` | Daraja app consumer secret |
| **M-Pesa** | `MPESA_SHORTCODE` | Lipa Na M-Pesa shortcode (STK Push) |
| **M-Pesa** | `MPESA_PASSKEY` | Daraja passkey for STK Push |
| **M-Pesa** | `MPESA_CALLBACK_URL` | Public URL for STK Push result callbacks |
| **M-Pesa** | `MPESA_DEPOSIT_CALLBACK_URL` | Public URL for deposit STK callbacks |
| **M-Pesa** | `MPESA_DEPOSIT_AMOUNT` | Fixed deposit amount (KSh) |
| **M-Pesa** | `MPESA_TEST_TOKEN` | Sandbox test auth token |
| **Cloudinary** | `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| **Cloudinary** | `CLOUDINARY_API_KEY` | Cloudinary API key |
| **Cloudinary** | `CLOUDINARY_API_SECRET` | Cloudinary API secret |
| **Email** | `EMAIL_USER` | Gmail address used as sender |
| **Email** | `EMAIL_PASSWORD` | Gmail app password (not account password) |

---

## API Documentation

All authenticated routes require `Authorization: Bearer <token>` in the request header.

### Auth — `/api/auth`

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register/buyer` | No | Register a new buyer (student) account |
| POST | `/api/auth/register/seller` | No | Register a seller account (`@strathmore.edu` email required) |
| POST | `/api/auth/login` | No | Log in (email or phone + password); rate-limited 10 req / 15 min per IP |
| POST | `/api/auth/forgot-password` | No | Request a password reset OTP |
| POST | `/api/auth/reset-password` | No | Submit OTP and set a new password |

### Seller — `/api/seller`

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/seller/upload-id` | Yes (seller) | Upload student ID image for verification |

### Listings — `/api/listings`

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/listings` | No | Browse active listings (filterable by category, search, price) |
| GET | `/api/listings/:listingId` | No | Get a single active listing |
| POST | `/api/listings` | Yes (seller) | Create a new listing (images via multipart/form-data) |
| GET | `/api/listings/my` | Yes (seller) | Get the authenticated seller's own listings |
| PUT | `/api/listings/:listingId` | Yes (seller) | Update listing content (owner only) |
| PATCH | `/api/listings/:listingId/status` | Yes (seller or admin) | Transition listing status (draft→active, active→sold/removed) |
| DELETE | `/api/listings/:listingId` | Yes (seller or admin) | Soft-delete listing (set status to removed) |

### Chat — `/api/chat`

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/chat/conversations` | Yes (seller) | List all buyer conversations for the authenticated seller |
| GET | `/api/chat/:listingId/messages` | Yes (buyer or seller) | Fetch message history for a listing conversation |
| PATCH | `/api/chat/:listingId/read` | Yes (buyer or seller) | Mark received messages as read |

**Real-time events (Socket.io):**

| Direction | Event | Description |
|---|---|---|
| Client → Server | `join_room` | Join chat room for `{ listingId, buyerId }` |
| Client → Server | `send_message` | Send a text message |
| Client → Server | `send_payment_request` | Seller sends in-chat payment request with `offerAmount` |
| Server → Client | `new_message` | Broadcast new text message to room |
| Server → Client | `payment_request_received` | Broadcast payment request to room |
| Server → Client | `room_joined` | Confirm room join |
| Server → Client | `chat_error` | Error details |

### Payments — `/api/payments`

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/payments/initiate` | Yes (buyer) | Initiate STK Push for a listing purchase |
| POST | `/api/payments/callback` | No (Daraja) | Receive STK Push result callback |
| POST | `/api/payments/deposit/callback` | No (Daraja) | Receive seller deposit callback |
| POST | `/api/payments/disburse` | Yes (seller) | Initiate B2C disbursement to seller |
| POST | `/api/payments/b2c/result` | No (Daraja) | Receive B2C disbursement result |
| POST | `/api/payments/b2c/timeout` | No (Daraja) | B2C timeout acknowledgement |
| GET | `/api/payments/status` | Yes | Poll payment status for a transaction |

### Ratings — `/api/ratings`

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/ratings` | Yes (buyer or seller) | Submit a rating for a completed transaction |
| GET | `/api/ratings/:userId` | No | Get all ratings and average score for a user |

### Users — `/api/users`

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/users/me` | Yes | Get the authenticated user's profile |
| PUT | `/api/users/me` | Yes | Update profile fields and/or change password |
| DELETE | `/api/users/me` | Yes | Deactivate account (soft delete) |

### Admin — `/api/admin`

All admin routes require a valid JWT **and** `role === 'admin'` (enforced by `requireAdmin` middleware server-side).

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/admin/applications` | Yes (admin) | List pending seller verification applications |
| PUT | `/api/admin/applications/:sellerId/approve` | Yes (admin) | Approve seller; trigger deposit STK Push |
| PUT | `/api/admin/applications/:sellerId/reject` | Yes (admin) | Reject seller; delete uploaded ID image |
| GET | `/api/admin/listings` | Yes (admin) | List all active listings across the platform |
| GET | `/api/admin/analytics` | Yes (admin) | Platform analytics (users, listings, transactions, revenue, 14-day signup trend) |

---

## Known Limitations

- **M-Pesa sandbox only** — all payment flows use Safaricom's sandbox environment; real money is never moved. Going live requires a registered Safaricom paybill/till and Daraja production credentials.
- **Password reset and notification emails may land in spam** for `@strathmore.edu` addresses due to Gmail sender domain / SPF alignment issues.
- **Manual seller ID review creates an admin bottleneck** — every seller application requires an admin to manually inspect a student ID photo. No automated verification is in place.
- **Admin deposit-bypass does not purge the Cloudinary copy of the ID image** — when an admin approves with `bypass_deposit: true`, the local disk copy is deleted but any Cloudinary upload is not explicitly purged in the bypass path.
- **In-memory login lockout** — the per-account lockout uses a `Map` in the Node.js process; it resets on server restart and is not shared across multiple instances.

---

## Testing

All verification has been done manually against the live Railway/Render deployment. There is no automated test suite. Modules verified:

- **Auth** — registration (buyer + seller), login, forgot/reset password, rate limiting (10 req / 15 min IP), per-account lockout (5 failed attempts / 15 min)
- **Seller verification** — student ID upload, admin approval (standard + deposit bypass), admin rejection
- **Listings** — create, browse, filter, detail view, edit, status transitions, admin removal
- **Chat** — real-time messaging via Socket.io, message history, read receipts, seller conversations inbox
- **Payments** — STK Push initiation, callback handling, B2C disbursement, payment status polling
- **Ratings** — submit rating post-transaction, view user rating profile
- **Admin** — application management, listing moderation, analytics dashboard
- **Security fixes** — server-side `requireAdmin` enforcement on all `/api/admin/*` routes verified pre/post fix with a buyer JWT; login rate limiting and lockout tested locally with 6 consecutive failed attempts

---

## Contributors

| Name | Student ID | Institution |
|---|---|---|
| Dwalo Aaron Lawanda | 190519 | Strathmore University — School of Computing and Engineering Sciences |

---

## Supervisor

**Mr. Kevin Ochieng' Omondi**
Strathmore University

---

## License

Academic project — Strathmore University. Not licensed for commercial use.
