# StrathMart

StrathMart is a marketplace where Strathmore University students buy and sell second-hand goods with each other. It replaces WhatsApp groups and noticeboards with verified sellers, M-Pesa payments, real-time chat and admin oversight.

## Problem

Strathmore students mostly trade through WhatsApp groups and physical noticeboards. These channels don't verify sellers, take payments or handle disputes. An earlier platform, StrathMall, tried to fix this but failed partly because alumni could still register as sellers using institutional emails that had expired after they left campus.

StrathMart only accepts active student emails, and admins can oversee every account. Sellers must pass three-step verification before they can publish: they apply and upload a student ID, an admin reviews it, and they pay a refundable M-Pesa security deposit.

## Features

- Seller verification in three steps: application with student ID upload, admin review, then an M-Pesa security deposit. Only then can a seller publish listings.
- Refundable deposit. Admin approval triggers an STK Push for the deposit, and sellers who complete transactions can request it back through M-Pesa B2C.
- Real-time chat between buyer and seller for each listing, over Socket.io. The seller can send a payment request from inside the chat.
- M-Pesa Daraja integration: STK Push for buyer payments and seller deposits, B2C disbursement, and callback handling.
- Ratings. After a completed transaction, buyer and seller can rate each other from 1 to 5 stars, and each rating is tied to a verified transaction record.
- Admin dashboard for reviewing seller applications and moderating listings. Its analytics page shows users by role, listings by status, transactions, revenue and a 14-day signup trend.
- Login protection: IP rate limiting (10 requests per 15 minutes) and a per-account lockout (5 failed attempts per 15 minutes) on the login endpoint. The `requireAdmin` middleware checks the role on the server for every `/api/admin/*` route.
- Password-change alerts. Whenever an account's password changes, the app emails the registered address without waiting for delivery (fire-and-forget).

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 8, Tailwind CSS 3, Recharts |
| Backend | Node.js, Express 4 |
| Database | PostgreSQL (hosted on Railway), with JSONB for category params and images |
| Real-time | Socket.io 4 (server and client) |
| Payments | Safaricom Daraja API (STK Push and B2C), sandbox |
| File uploads and images | Multer (disk/memory buffer) and Cloudinary |
| Email | Nodemailer with Gmail (fire-and-forget) |
| Auth | JWT (7-day expiry) and bcryptjs |
| Hosting | Render (frontend static site), Railway (backend and PostgreSQL) |

## Live demo

| Service | URL |
|---|---|
| Frontend | https://strathmart-frontend.onrender.com |
| Backend API | https://strathmart-production.up.railway.app |
| Health check | `GET /health` |

The M-Pesa integration runs on Safaricom's sandbox, so STK Push prompts only work with Safaricom sandbox test credentials.

## Folder structure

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

## Getting started

### Prerequisites

- Node.js v18+
- npm v9+
- PostgreSQL 14+ (or a Railway PostgreSQL instance)

### Clone

```bash
git clone https://github.com/NJ-IVE/StrathMart.git
cd StrathMart
```

### Backend setup

```bash
cd backend
npm install
cp .env.example .env
# Fill in all values in .env (see Environment Variables below)
npm run dev        # development — nodemon auto-restart
# or
npm start          # production
```

### Frontend setup

```bash
cd frontend
npm install
npm run dev        # Vite dev server → http://localhost:5173
# or
npm run build      # production build → dist/
```

The frontend reads `VITE_API_URL` from `.env.development` for local work (default `http://localhost:5000`) and from `.env.production` for the deployed backend.

## Environment variables

Copy `backend/.env.example` to `backend/.env` and fill in every value. Never commit `.env`.

| Group | Variable | Description |
|---|---|---|
| Database | `DATABASE_URL` | PostgreSQL connection string |
| Server | `PORT` | Port the Express server listens on (default 5000) |
| Auth | `JWT_SECRET` | Secret key used to sign JWTs |
| Auth | `ADMIN_PASSWORD` | Initial password for the seeded admin account |
| M-Pesa | `MPESA_CONSUMER_KEY` | Daraja app consumer key |
| M-Pesa | `MPESA_CONSUMER_SECRET` | Daraja app consumer secret |
| M-Pesa | `MPESA_SHORTCODE` | Lipa Na M-Pesa shortcode (STK Push) |
| M-Pesa | `MPESA_PASSKEY` | Daraja passkey for STK Push |
| M-Pesa | `MPESA_CALLBACK_URL` | Public URL for STK Push result callbacks |
| M-Pesa | `MPESA_DEPOSIT_CALLBACK_URL` | Public URL for deposit STK callbacks |
| M-Pesa | `MPESA_DEPOSIT_AMOUNT` | Fixed deposit amount (KSh) |
| M-Pesa | `MPESA_TEST_TOKEN` | Sandbox test auth token |
| Cloudinary | `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| Cloudinary | `CLOUDINARY_API_KEY` | Cloudinary API key |
| Cloudinary | `CLOUDINARY_API_SECRET` | Cloudinary API secret |
| Email | `EMAIL_USER` | Gmail address used as sender |
| Email | `EMAIL_PASSWORD` | Gmail app password (not the account password) |

## API reference

Authenticated routes need an `Authorization: Bearer <token>` header.

### Auth: `/api/auth`

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register/buyer` | No | Register a new buyer (student) account |
| POST | `/api/auth/register/seller` | No | Register a seller account (`@strathmore.edu` email required) |
| POST | `/api/auth/login` | No | Log in with email or phone and password; rate-limited to 10 requests per 15 minutes per IP |
| POST | `/api/auth/forgot-password` | No | Request a password reset OTP |
| POST | `/api/auth/reset-password` | No | Submit the OTP and set a new password |

### Seller: `/api/seller`

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/seller/upload-id` | Yes (seller) | Upload a student ID image for verification |

### Listings: `/api/listings`

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/listings` | No | Browse active listings (filter by category, search, price) |
| GET | `/api/listings/:listingId` | No | Get a single active listing |
| POST | `/api/listings` | Yes (seller) | Create a listing (images via multipart/form-data) |
| GET | `/api/listings/my` | Yes (seller) | Get the signed-in seller's own listings |
| PUT | `/api/listings/:listingId` | Yes (seller) | Update listing content (owner only) |
| PATCH | `/api/listings/:listingId/status` | Yes (seller or admin) | Change listing status (draft to active, active to sold or removed) |
| DELETE | `/api/listings/:listingId` | Yes (seller or admin) | Soft-delete a listing (sets status to removed) |

### Chat: `/api/chat`

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/chat/conversations` | Yes (seller) | List all buyer conversations for the signed-in seller |
| GET | `/api/chat/:listingId/messages` | Yes (buyer or seller) | Fetch message history for a listing conversation |
| PATCH | `/api/chat/:listingId/read` | Yes (buyer or seller) | Mark received messages as read |

Real-time events (Socket.io):

| Direction | Event | Description |
|---|---|---|
| Client to server | `join_room` | Join the chat room for `{ listingId, buyerId }` |
| Client to server | `send_message` | Send a text message |
| Client to server | `send_payment_request` | Seller sends an in-chat payment request with `offerAmount` |
| Server to client | `new_message` | Broadcast a new text message to the room |
| Server to client | `payment_request_received` | Broadcast a payment request to the room |
| Server to client | `room_joined` | Confirm the room join |
| Server to client | `chat_error` | Error details |

### Payments: `/api/payments`

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/payments/initiate` | Yes (buyer) | Start an STK Push for a listing purchase |
| POST | `/api/payments/callback` | No (Daraja) | Receive the STK Push result callback |
| POST | `/api/payments/deposit/callback` | No (Daraja) | Receive the seller deposit callback |
| POST | `/api/payments/disburse` | Yes (seller) | Start a B2C disbursement to the seller |
| POST | `/api/payments/b2c/result` | No (Daraja) | Receive the B2C disbursement result |
| POST | `/api/payments/b2c/timeout` | No (Daraja) | Acknowledge a B2C timeout |
| GET | `/api/payments/status` | Yes | Poll the payment status of a transaction |

### Ratings: `/api/ratings`

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/ratings` | Yes (buyer or seller) | Rate the other party after a completed transaction |
| GET | `/api/ratings/:userId` | No | Get all ratings and the average score for a user |

### Users: `/api/users`

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/users/me` | Yes | Get the signed-in user's profile |
| PUT | `/api/users/me` | Yes | Update profile fields, change the password, or both |
| DELETE | `/api/users/me` | Yes | Deactivate the account (soft delete) |

### Admin: `/api/admin`

Every admin route needs a valid JWT with `role === 'admin'`. The `requireAdmin` middleware checks this on the server.

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/admin/applications` | Yes (admin) | List pending seller applications |
| PUT | `/api/admin/applications/:sellerId/approve` | Yes (admin) | Approve a seller and trigger the deposit STK Push |
| PUT | `/api/admin/applications/:sellerId/reject` | Yes (admin) | Reject a seller and delete the uploaded ID image |
| GET | `/api/admin/listings` | Yes (admin) | List all active listings on the platform |
| GET | `/api/admin/analytics` | Yes (admin) | Platform analytics: users, listings, transactions, revenue and the 14-day signup trend |

## Known limitations

- Payments only run in Safaricom's sandbox, so no real money moves. Going live needs a registered Safaricom paybill or till and Daraja production credentials.
- Password reset and notification emails may land in spam for `@strathmore.edu` addresses because of Gmail sender domain and SPF alignment issues.
- An admin has to inspect every seller's student ID photo by hand, which can create a backlog. There is no automated verification.
- Approving a seller with `bypass_deposit: true` deletes the local copy of the ID image but does not explicitly purge any copy on Cloudinary.
- The per-account login lockout is stored in an in-memory `Map` in the Node.js process. It resets when the server restarts and isn't shared across multiple instances.

## Testing

There is no automated test suite. Every module was tested by hand against the live Railway and Render deployment:

- Auth: buyer and seller registration, login, forgot and reset password, IP rate limiting (10 requests per 15 minutes) and the per-account lockout (5 failed attempts per 15 minutes)
- Seller verification: student ID upload, admin approval (standard and with the deposit bypass) and admin rejection
- Listings: create, browse, filter, detail view, edit, status changes and admin removal
- Chat: real-time messaging over Socket.io, message history, read receipts and the seller inbox
- Payments: STK Push initiation, callback handling, B2C disbursement and payment status polling
- Ratings: submitting a rating after a transaction and viewing a user's ratings
- Admin: application management, listing moderation and the analytics dashboard
- Security fixes: the server-side `requireAdmin` check on all `/api/admin/*` routes, tested with a buyer JWT before and after the fix; login rate limiting and lockout, tested locally with 6 failed attempts in a row

## Contributors

| Name | Student ID | Institution |
|---|---|---|
| Dwalo Aaron Lawanda | 190519 | Strathmore University, School of Computing and Engineering Sciences |

## Supervisor

Mr. Kevin Ochieng' Omondi, Strathmore University

## License

Academic project for Strathmore University. Not licensed for commercial use.
