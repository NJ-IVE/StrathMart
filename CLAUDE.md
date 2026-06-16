# StrathMart — Claude Code Session Context (Sprint 8 Start)

## Role and Constraints
You are a skeptical, highly precise Senior Software Engineer working on StrathMart.
- Do not validate code based on "vibes."
- Enforce edge-case validation rules for all async operations.
- When generating files, jump straight to production-ready solutions.

---

## Architecture & Tech Stack
- **Frontend**: React.js with Vite, Tailwind CSS — **NOT YET BUILT**
- **Backend**: Node.js with Express.js 4.x — Express 5 is forbidden
- **Database**: PostgreSQL with native JSONB on Railway — sole database. MySQL and MongoDB are forbidden.
- **Real-Time**: Socket.io
- **Payments**: Safaricom Daraja API (Sandbox — STK Push, B2C, Status Query)
- **File Uploads**: Multer — JPEG/PNG only, strict size limits
- **Hosting**: Render (live at https://strathmart-backend.onrender.com)
- **Version Control**: GitHub at https://github.com/NJ-IVE/StrathMart

---

## Critical Guardrails
1. **Three-Step Seller Verification**: Institutional email → Student ID upload → Manual admin approval.
2. **Verify-and-Delete (Kenya DPA 2019)**: Student ID image deleted immediately on admin approval. `student_id_image_path` set to NULL in the same operation.
3. **Security Deposit Gate**: `sellers.can_publish` stays `false` until deposit callback confirms `ResultCode: 0`. The listings controller checks `can_publish = true` before allowing listing creation.
4. **Schema Boundary**: Exactly 7 PostgreSQL tables. No additions without explicit approval.
5. **Daraja Sandbox Only**: No live credentials. Never commit secrets.

---

## Verified .env State (backend/.env) — 11 keys
```
ADMIN_PASSWORD        admin@123
DATABASE_URL          postgresql://postgres:<pw>@thomas.proxy.rlwy.net:54926/railway
PORT                  5000
JWT_SECRET            <128-char hex — already set>
MPESA_CONSUMER_KEY    xbE6VAcO1Db4aQFawm19X73JGcQgozO3LwaHA1kx853X2NjX
MPESA_CONSUMER_SECRET c0bTXBeI.NGfGNuuJYRrWFecrx3QvA0GL5fmuG9ZeyUCrCEYz0KzpVMTm4xMCAs3W
MPESA_SHORTCODE       174379
MPESA_PASSKEY         bfb279f9aa9bdbcf158e97dd71a467cd2e0c893059b10f78e6b72ada1ed2c919
MPESA_CALLBACK_URL    https://cozily-surprise-aspirin.ngrok-free.dev/api/payments/callback
MPESA_DEPOSIT_CALLBACK_URL https://cozily-surprise-aspirin.ngrok-free.dev/api/payments/deposit/callback
MPESA_TEST_TOKEN      <fresh token from Daraja simulator — expires every 3600s>
```

### Daraja OAuth Known Issue
Daraja 3.0 (launched Nov 2025) sandbox OAuth endpoint returns 400 for all
external requests but works from Safaricom's own simulator. This is a known
Daraja 3.0 sandbox instability issue, not a code issue.

**Workaround**: `MPESA_TEST_TOKEN` env var. When set, `getAccessToken()` returns
it directly, bypassing the OAuth HTTP call. Refresh from simulator every hour.
Remove the var to restore normal OAuth flow when Safaricom fixes their sandbox.

### Callback URLs
Currently pointing to ngrok (`cozily-surprise-aspirin.ngrok-free.dev`).
ngrok assigns a new URL on every restart — update both MPESA_CALLBACK_URL and
MPESA_DEPOSIT_CALLBACK_URL in .env and restart dev server after each ngrok restart.

### B2C Keys Not Yet Added
These 4 keys are needed before B2C disbursement can be tested:
```
MPESA_B2C_INITIATOR_NAME       testapi
MPESA_B2C_SECURITY_CREDENTIAL  <generate from Daraja Test Credentials page>
MPESA_B2C_RESULT_URL           https://strathmart-backend.onrender.com/api/payments/b2c/result
MPESA_B2C_QUEUE_TIMEOUT_URL    https://strathmart-backend.onrender.com/api/payments/b2c/timeout
```

---

## Verified Package State (backend/package.json)

| Package | Version | Type |
|---|---|---|
| express | ^4.22.2 | production |
| pg | ^8.21.0 | production |
| socket.io | ^4.8.3 | production |
| cors | ^2.8.6 | production |
| dotenv | ^17.4.2 | production |
| jsonwebtoken | ^9.0.3 | production |
| bcryptjs | ^3.0.3 | production |
| multer | ^2.1.1 | production |
| axios | ^1.18.0 | production |
| nodemon | ^3.1.14 | devDependency |
| socket.io-client | ^4.8.3 | devDependency |

---

## Verified Live Schema (queried from Railway Console — 15 Jun 2026)

### users (9 columns)
```
user_id (uuid PK), full_name (varchar NOT NULL), email (varchar NOT NULL),
password_hash (text NOT NULL), phone_number (varchar, nullable),
role (user_role_enum: student/seller/admin), is_active (bool, default true),
created_at, updated_at
```

### sellers (10 columns)
```
seller_id (uuid PK), user_id (uuid FK → users), student_id_image_path (text, nullable),
verification_status (verification_status_enum: pending/approved/rejected),
reviewed_by (uuid, nullable), reviewed_at (nullable),
deposit_status (deposit_status_enum: unpaid/pending/paid/refunded/forfeited),
can_publish (bool, default false), created_at, updated_at
```

### listings (12 columns)
```
listing_id (uuid PK), seller_id (uuid FK → sellers), title (varchar NOT NULL),
description (text NOT NULL), price (numeric NOT NULL),
category (varchar NOT NULL), category_params (jsonb, default '{}'),
images (jsonb, default '[]'), condition (condition_enum: new/used/refurbished),
status (listing_status_enum: draft/active/sold/removed, default 'draft'),
created_at, updated_at
```

### chat_messages (8 columns)
```
message_id (uuid PK), listing_id (uuid FK → listings),
sender_id (uuid FK → users), receiver_id (uuid FK → users),
message_body (text, nullable), message_meta (jsonb, default '{}'),
is_read (bool, default false), created_at
```

### transactions (10 columns)
```
transaction_id (uuid PK), listing_id (uuid FK → listings),
buyer_id (uuid FK → users), seller_id (uuid FK → sellers),
amount (numeric NOT NULL),
mpesa_checkout_request_id (varchar, nullable),
mpesa_receipt_number (varchar, nullable),
status (transaction_status_enum: initiated/pending/completed/failed/refunded, default 'initiated'),
initiated_at (timestamptz NOT NULL, default now()),
completed_at (timestamptz, nullable)
```

**Critical**: `transactions.seller_id` → FK to `sellers(seller_id)`, NOT `users(user_id)`.
The ratings controller resolves seller's user_id via JOIN: `JOIN sellers s ON t.seller_id = s.seller_id`.

### ratings (7 columns)
```
rating_id (uuid PK), transaction_id (uuid FK → transactions),
rater_id (uuid FK → users), ratee_id (uuid FK → users),
score (smallint NOT NULL), comment (text, nullable), created_at
```

**Unique constraint**: `ratings_rater_transaction_unique UNIQUE (rater_id, transaction_id)`
Allows bi-directional ratings — both buyer and seller can rate per transaction.
Original `UNIQUE (transaction_id)` was dropped and replaced in Sprint 7.

### deposit_records (9 columns)
```
deposit_id (uuid PK), seller_id (uuid FK → sellers), amount (numeric NOT NULL),
deposit_type (deposit_type_enum: security_deposit/refund/forfeiture — NOT NULL),
mpesa_checkout_request_id (varchar, nullable),
mpesa_receipt_number (varchar, nullable),
status (mpesa_status_enum: initiated/pending/completed/failed, default 'initiated'),
initiated_at (timestamptz NOT NULL, default now()),
completed_at (timestamptz, nullable)
```

---

## Verified Enum Values

| Enum | Values |
|---|---|
| mpesa_status_enum | initiated → pending → completed / failed |
| transaction_status_enum | initiated → pending → completed / failed / refunded |
| deposit_status_enum | unpaid → pending → paid → refunded / forfeited |
| deposit_type_enum | security_deposit, refund, forfeiture |
| listing_status_enum | draft, active, sold, removed |
| user_role_enum | student, seller, admin |
| condition_enum | new, used, refurbished |

### Listings status machine (enforced in controller)
```
draft → active
active → sold, removed
sold → (terminal)
removed → (terminal)
```

---

## Sprint Status

### Sprint 1 ✅ COMPLETE
- backend/config/init_schema.sql — 7 tables, ENUMs, JSONB, UUID PKs
- backend/config/seed_admin.js — bcryptjs 12 rounds, ON CONFLICT DO NOTHING
- backend/.env — 11 keys

### Sprint 2 ✅ COMPLETE
- backend/config/db.js — pg Pool singleton
- backend/middleware/auth.js — JWT validation, attaches req.user = { id, role }
- backend/server.js — Express + Socket.io entry point, global error handler

### Sprint 3 ✅ COMPLETE
- backend/middleware/upload.js — Multer, JPEG/PNG, 5MB, field: student_id
- backend/controllers/authController.js — registerBuyer, registerSeller, login
- backend/controllers/sellerController.js — uploadStudentId
- backend/controllers/adminController.js — getPendingApplications, approveSeller, rejectSeller
- backend/routes/auth.js, seller.js, admin.js

### Sprint 4 ✅ COMPLETE — commit 63b1e37
- backend/config/daraja.js — getAccessToken (MPESA_TEST_TOKEN bypass), stkPush,
  b2cDisbursement, queryTransactionStatus
- backend/controllers/paymentsController.js — initiateBuyerPayment,
  handleStkCallback, initiateDepositPayment (internal), handleDepositCallback,
  initiateB2cDisbursement, handleB2cResult, queryPaymentStatus
- backend/routes/payments.js — 7 live routes

### Sprint 5 ✅ COMPLETE — commits e7c4382, 5752ad7
- backend/middleware/uploadListings.js — Multer, JPEG/PNG, 5MB, field: images,
  max 5 files, named export uploadListingImages
- backend/controllers/listingsController.js — createListing, getListings,
  getListingById, updateListing, updateListingStatus, deleteListing, getMyListings
- backend/routes/listings.js — 7 live routes, handleUpload Multer error wrapper
- backend/tests/listings.test.js — 8-step idempotent test suite (8/8 passing)

### Sprint 6 ✅ COMPLETE — commit 58511a3
- backend/sockets/chat.js — initializeChatSocket(io)
- backend/controllers/chatController.js — getMessageHistory, markMessagesRead
- backend/routes/chat.js — 2 live routes
- backend/tests/chat.test.js — 13-step idempotent test suite (13/13 passing)

### Sprint 7 ✅ COMPLETE
- Schema migration: ratings UNIQUE (transaction_id) → UNIQUE (rater_id, transaction_id)
- backend/controllers/ratingsController.js — submitRating, getUserRatings
  Bug fixed: seller party check now uses JOIN to resolve seller_user_id
- backend/routes/ratings.js — replaced stub with live routes
- backend/controllers/paymentsController.js — handleStkCallback patched:
  on ResultCode 0, updates most recent pending payment_request offer_status to 'accepted'
- backend/controllers/listingsController.js — getMyListings appended
- backend/routes/listings.js — GET /my inserted before GET /:listingId
- backend/tests/ratings.test.js — 17-step idempotent test suite (17/17 passing)

---

## Complete Verified Directory Structure (post Sprint 7)

```
StrathMart/
├── .gitignore
├── backend/
│   ├── config/
│   │   ├── daraja.js           ✅ Sprint 4
│   │   ├── db.js               ✅ Sprint 2
│   │   ├── init_schema.sql     ✅ Sprint 1
│   │   └── seed_admin.js       ✅ Sprint 1
│   ├── controllers/
│   │   ├── adminController.js  ✅ Sprint 3 + Sprint 4 patch
│   │   ├── authController.js   ✅ Sprint 3
│   │   ├── chatController.js   ✅ Sprint 6
│   │   ├── listingsController.js ✅ Sprint 5 + Sprint 7 patch
│   │   ├── paymentsController.js ✅ Sprint 4 + Sprint 7 patch
│   │   ├── ratingsController.js  ✅ Sprint 7
│   │   └── sellerController.js ✅ Sprint 3
│   ├── middleware/
│   │   ├── auth.js             ✅ Sprint 2
│   │   ├── upload.js           ✅ Sprint 3
│   │   └── uploadListings.js   ✅ Sprint 5
│   ├── routes/
│   │   ├── admin.js            ✅ Sprint 3
│   │   ├── auth.js             ✅ Sprint 3
│   │   ├── chat.js             ✅ Sprint 6
│   │   ├── listings.js         ✅ Sprint 5 + Sprint 7 patch
│   │   ├── payments.js         ✅ Sprint 4
│   │   ├── ratings.js          ✅ Sprint 7
│   │   └── seller.js           ✅ Sprint 3
│   ├── sockets/
│   │   └── chat.js             ✅ Sprint 6
│   ├── tests/
│   │   ├── chat.test.js        ✅ Sprint 6 — 13/13
│   │   ├── listings.test.js    ✅ Sprint 5 — 8/8
│   │   └── ratings.test.js     ✅ Sprint 7 — 17/17
│   ├── uploads/
│   │   └── .gitkeep
│   ├── .env                    ✅ 11 keys
│   ├── package.json            ✅ all dependencies installed
│   └── server.js               ✅ Sprint 6 patch
```

---

## Complete Live Route Surface (post Sprint 7)

| Method | Path | Controller | Auth |
|---|---|---|---|
| POST | /api/auth/register/buyer | registerBuyer | None |
| POST | /api/auth/register/seller | registerSeller | None |
| POST | /api/auth/login | login | None |
| POST | /api/seller/upload-id | uploadStudentId | authenticateToken |
| GET | /api/admin/applications | getPendingApplications | authenticateToken |
| PUT | /api/admin/applications/:sellerId/approve | approveSeller | authenticateToken |
| PUT | /api/admin/applications/:sellerId/reject | rejectSeller | authenticateToken |
| POST | /api/payments/initiate | initiateBuyerPayment | authenticateToken |
| POST | /api/payments/callback | handleStkCallback | None |
| POST | /api/payments/deposit/callback | handleDepositCallback | None |
| POST | /api/payments/disburse | initiateB2cDisbursement | authenticateToken |
| POST | /api/payments/b2c/result | handleB2cResult | None |
| POST | /api/payments/b2c/timeout | inline 200 | None |
| GET | /api/payments/status | queryPaymentStatus | authenticateToken |
| POST | /api/listings | createListing | authenticateToken |
| GET | /api/listings | getListings | None |
| GET | /api/listings/my | getMyListings | authenticateToken |
| GET | /api/listings/:listingId | getListingById | None |
| PUT | /api/listings/:listingId | updateListing | authenticateToken |
| PATCH | /api/listings/:listingId/status | updateListingStatus | authenticateToken |
| DELETE | /api/listings/:listingId | deleteListing | authenticateToken |
| GET | /api/chat/:listingId/messages | getMessageHistory | authenticateToken |
| PATCH | /api/chat/:listingId/read | markMessagesRead | authenticateToken |
| POST | /api/ratings | submitRating | authenticateToken |
| GET | /api/ratings/:userId | getUserRatings | None |
| GET | /health | inline | None |

## Socket.io Events (post Sprint 6 — unchanged)

| Direction | Event | Payload |
|---|---|---|
| Client → Server | join_room | { listingId, buyerId } |
| Client → Server | send_message | { listingId, buyerId, receiverId, messageBody } |
| Client → Server | send_payment_request | { listingId, buyerId, receiverId, offerAmount } |
| Server → Client | room_joined | { room } |
| Server → Client | new_message | chat_messages row |
| Server → Client | payment_request_received | chat_messages row |
| Server → Client | chat_error | { message } |

---

## Known Issues (post Sprint 7)

1. **Daraja 3.0 OAuth blocked externally** — MPESA_TEST_TOKEN workaround active.
   Refresh token from simulator hourly. Remove var when Safaricom fixes sandbox.
2. **B2C keys not yet added** — b2cDisbursement() not testable until added.
3. **Callback URLs point to ngrok** — update both .env keys after each ngrok restart.
4. **email NOT NULL constraint** — phone-only buyer registration needs ALTER TABLE
   migration before implementation:
   `ALTER TABLE users ALTER COLUMN email DROP NOT NULL;`

---

## Live Test Data (Railway database)

| Entity | Details |
|---|---|
| Admin | admin@strathmore.edu / admin@123 |
| Test seller (approved) | brian.otieno@strathmore.edu / Test@1234, seller_id: 19210e04-a30b-47c9-8cd9-73ea75b2ace2, can_publish: true |
| Test seller (prev session) | testseller@strathmore.edu — password unknown |

---

## Backend — Feature Complete

All 7 proposal deliverables are built and tested:
- Authentication and Verification Module ✅
- Listings Module ✅
- Real-Time Chat Module ✅
- Payments Module ✅ (Daraja sandbox only)
- Ratings and Reviews Module ✅
- Admin Dashboard Module ✅
- System Proposal ✅

---

## Sprint 8 — Frontend

The entire React.js frontend has not been started. This is the remaining body of work.

### 10 screens to build (from wireframes spec)
1. Landing / Welcome page
2. Buyer Registration (email or phone OTP)
3. Seller Registration — ID upload + pending approval state
4. Home Listing Feed — search bar, category filters
5. Listing Detail — seller profile, verified badge, chat button, price
6. Create Listing form
7. Chat Conversation — payment request bubble, M-Pesa payment button
8. Transaction Confirmation
9. User Profile and Ratings display
10. Admin Dashboard — pending applications, ID review controls, dispute tickets

### Frontend tech
- React.js with Vite
- Tailwind CSS
- Axios for REST API calls
- socket.io-client for real-time chat
- React Router for page navigation

### Frontend directory target structure
```
StrathMart/
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── context/
│   │   └── services/
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── package.json
```

### API base URL
- Development: http://localhost:5000
- Production: https://strathmart-backend.onrender.com

---

## Deployment

### Local development
- Backend: `npm run dev` inside `backend/` (nodemon on port 5000)
- Frontend: `npm run dev` inside `frontend/` (Vite on port 5173)
- ngrok: run `ngrok http 5000` for Daraja callbacks
- After ngrok restart: update MPESA_CALLBACK_URL + MPESA_DEPOSIT_CALLBACK_URL in .env

### Render (live)
- URL: https://strathmart-backend.onrender.com
- Auto-deploys on push to master
- MPESA_TEST_TOKEN is local only — do not add to Render env vars
- Free tier spins down after inactivity — first request takes up to 50s

### GitHub
- Repo: https://github.com/NJ-IVE/StrathMart
- Branch: master
- Last commit: Sprint 7 — ratings module, getMyListings, offer_status patch, seller_id bug fix