# StrathMart — Claude Code Session Context (Sprint 4 — Phase 2 Start)

## Role and Constraints
You are a skeptical, highly precise Senior Software Engineer working on StrathMart.
- Do not validate code based on "vibes."
- Enforce edge-case validation rules for asynchronous M-Pesa callbacks.
- When generating files, jump straight to production-ready solutions.

---

## Architecture & Tech Stack
- **Frontend**: React.js with Vite, Tailwind CSS
- **Backend**: Node.js with Express.js 4.x — Express 5 is forbidden
- **Database**: PostgreSQL with native JSONB on Railway — sole database. MySQL and MongoDB are forbidden.
- **Real-Time**: Socket.io
- **Payments**: Safaricom Daraja API (Sandbox — STK Push, B2C, Status Query)
- **File Uploads**: Multer — JPEG/PNG only, strict size limits
- **Hosting**: Render

---

## Critical Guardrails
1. **Three-Step Seller Verification**: Institutional email → Student ID upload → Manual admin approval.
2. **Verify-and-Delete (Kenya DPA 2019)**: Student ID image deleted immediately on admin approval. `student_id_image_path` set to NULL in the same operation.
3. **Security Deposit Gate**: `sellers.can_publish` stays `false` until deposit callback confirms `ResultCode: 0`. The listings controller must check `can_publish = true` before allowing listing creation.
4. **Schema Boundary**: Exactly 7 PostgreSQL tables. No additions without explicit approval.
5. **Daraja Sandbox Only**: No live credentials. Never commit secrets.

---

## Verified .env State (backend/.env) — 10 keys confirmed present

```
ADMIN_PASSWORD
DATABASE_URL         postgresql://postgres:<pw>@thomas.proxy.rlwy.net:54926/railway
PORT                 5000
JWT_SECRET           <128-char hex — already set>
MPESA_CONSUMER_KEY   5l9OQV6zpI1dprpYotlt9dlZajLfnfEoaU3Xad9RauJ8TVsC
MPESA_CONSUMER_SECRET  3N4i3qG55RvFCWPWy50vOskJu9OzQFaP2ZGGo0rdwCWEgBkEJKCVZuJLT4XYA4m9
MPESA_SHORTCODE      174379
MPESA_PASSKEY        bfb279f9aa9bdbcf158e97dd71a467cd2e0c893059b10f78e6b72ada1ed2c919
MPESA_CALLBACK_URL   https://placeholder.onrender.com/api/payments/callback
MPESA_DEPOSIT_CALLBACK_URL  https://placeholder.onrender.com/api/payments/deposit/callback
```

B2C keys (MPESA_B2C_INITIATOR_NAME, MPESA_B2C_SECURITY_CREDENTIAL,
MPESA_B2C_RESULT_URL, MPESA_B2C_QUEUE_TIMEOUT_URL) are not yet added.
B2C disbursement is the last flow implemented.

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

---

## Verified Live Schema (queried from Railway Console — 15 Jun 2026)

### users (9 columns — verified Sprint 3)
user_id (uuid PK), full_name, email, password_hash, phone_number (nullable),
role (user_role_enum: student/seller/admin), is_active (bool, default true),
created_at, updated_at

### sellers (10 columns — verified Sprint 3)
seller_id (uuid PK), user_id (uuid FK), student_id_image_path (text, nullable),
verification_status (verification_status_enum: pending/approved/rejected),
reviewed_by (uuid, nullable), reviewed_at (nullable),
deposit_status (deposit_status_enum: unpaid/pending/paid/refunded/forfeited),
can_publish (bool, default false), created_at, updated_at

### listings (12 columns — verified Sprint 4)
listing_id (uuid PK), seller_id (uuid FK), title (varchar NOT NULL),
description (text NOT NULL), price (numeric NOT NULL),
category (varchar NOT NULL), category_params (jsonb, default '{}'),
images (jsonb, default '[]'), condition (USER-DEFINED enum),
status (listing_status_enum: draft/active/sold/removed, default 'draft'),
created_at, updated_at

### chat_messages (8 columns — verified Sprint 4)
message_id (uuid PK), listing_id (uuid FK — NOT conversation_id),
sender_id (uuid FK), receiver_id (uuid FK),
message_body (text, nullable), message_meta (jsonb, default '{}'),
is_read (bool, default false), created_at

### transactions (10 columns — verified Sprint 4)
transaction_id (uuid PK), listing_id (uuid FK), buyer_id (uuid FK),
seller_id (uuid FK), amount (numeric NOT NULL),
mpesa_checkout_request_id (varchar, nullable),
mpesa_receipt_number (varchar, nullable),
status (transaction_status_enum: initiated/pending/completed/failed/refunded,
  default 'initiated'),
initiated_at (timestamptz NOT NULL, default now()),
completed_at (timestamptz, nullable)

### ratings (7 columns — verified Sprint 4)
rating_id (uuid PK), transaction_id (uuid FK), rater_id (uuid FK),
ratee_id (uuid FK), score (smallint NOT NULL), comment (text, nullable),
created_at

### deposit_records (9 columns — verified Sprint 4)
deposit_id (uuid PK), seller_id (uuid FK), amount (numeric NOT NULL),
deposit_type (deposit_type_enum: security_deposit/refund/forfeiture — NOT NULL, no default),
mpesa_checkout_request_id (varchar, nullable),
mpesa_receipt_number (varchar, nullable),
status (mpesa_status_enum: initiated/pending/completed/failed, default 'initiated'),
initiated_at (timestamptz NOT NULL, default now()),
completed_at (timestamptz, nullable)

---

## Verified Enum Values

| Enum | Values |
|---|---|
| mpesa_status_enum | initiated → pending → completed / failed |
| transaction_status_enum | initiated → pending → completed / failed / refunded |
| deposit_status_enum | unpaid → pending → paid → refunded / forfeited |
| deposit_type_enum | security_deposit, refund, forfeiture |
| listing_status_enum | draft, active, sold, removed |

---

## Critical Schema Facts for Payment Controller Writes

- `deposit_records.deposit_type` is NOT NULL with no default — must always be supplied explicitly
- On successful deposit callback: set `deposit_records.status = 'completed'` (mpesa_status_enum) AND `sellers.deposit_status = 'paid'` (deposit_status_enum) — two different enums, two different tables
- On successful buyer payment callback: set `transactions.status = 'completed'`
- Idempotency check required on every callback before any DB write — check if status is already 'completed' or 'failed'
- All Daraja-facing callback routes must return HTTP 200 regardless of internal outcome — Daraja retries on non-200

---

## Daraja API Reference

### Sandbox base URL
```
https://sandbox.safaricom.co.ke
```

### STK Push callback body (success)
```json
{
  "Body": {
    "stkCallback": {
      "MerchantRequestID": "...",
      "CheckoutRequestID": "...",
      "ResultCode": 0,
      "ResultDesc": "The service request is processed successfully.",
      "CallbackMetadata": {
        "Item": [
          { "Name": "Amount", "Value": 500 },
          { "Name": "MpesaReceiptNumber", "Value": "NLJ7RT61SV" },
          { "Name": "TransactionDate", "Value": 20191219102115 },
          { "Name": "PhoneNumber", "Value": 254708374149 }
        ]
      }
    }
  }
}
```
Failure: ResultCode is non-zero, CallbackMetadata is absent.
Only ResultCode 0 is a confirmed payment.

### B2C result body
```json
{ "Result": { "ConversationID": "...", "ResultCode": 0 } }
```

---

## Sprint Status

### Sprint 1 ✅ COMPLETE
- backend/config/init_schema.sql — 7 tables, ENUMs, JSONB, UUID PKs
  ⚠️ Hardcoded admin INSERT block removed in Sprint 4 Phase 0.2
- backend/config/seed_admin.js — bcryptjs 12 rounds, ON CONFLICT DO NOTHING
- backend/.env — now 10 keys

### Sprint 2 ✅ COMPLETE
- backend/config/db.js — pg Pool singleton, exports { pool, testConnection }
- backend/middleware/auth.js — JWT validation, exports { authenticateToken }, attaches req.user = { id, role }
- backend/server.js — Express + Socket.io entry point, global error handler, /health endpoint

### Sprint 3 ✅ COMPLETE
- backend/middleware/upload.js — Multer, JPEG/PNG, 5MB, field: student_id
- backend/controllers/authController.js — registerBuyer, registerSeller, login
- backend/controllers/sellerController.js — uploadStudentId
- backend/controllers/adminController.js — getPendingApplications, approveSeller (verify-and-delete), rejectSeller
  ⚠️ approveSeller has a placeholder comment marking where Sprint 4 deposit STK Push call is inserted
- backend/routes/auth.js — 3 live routes
- backend/routes/seller.js — 1 live route
- backend/routes/admin.js — 3 live routes

### Sprint 4 — In Progress

#### Phase 0 — Pre-flight ✅ ALL COMPLETE
- 0.1 ✅ Schema verified for all 7 tables
- 0.2 ✅ init_schema.sql admin INSERT removed
- 0.3 ✅ 6 Daraja keys added to .env
- 0.4 ✅ axios installed
- 0.5 — Callback URLs are placeholder values. Update before first live STK Push test.

#### Phase 1 ✅ COMPLETE
- backend/config/daraja.js — 141 lines, verified
  Exports: getAccessToken(), stkPush(), b2cDisbursement(), queryTransactionStatus()
  Private helpers: formatPhone(), getTimestampAndPassword()
  Token cache: in-memory, 60-second refresh buffer

#### Phase 2 — IN PROGRESS
- backend/controllers/paymentsController.js — TO BE CREATED NOW

#### Phase 3 — Pending
- backend/routes/payments.js — replace stub with live routes

#### Phase 4 — Pending
- backend/controllers/adminController.js — insert initiateDepositPayment call inside approveSeller

---

## Complete Directory Structure (post Sprint 3 + Sprint 4 Phase 1)

```
StrathMart/
├── backend/
│   ├── config/
│   │   ├── daraja.js             ✅ Sprint 4 Phase 1
│   │   ├── db.js                 ✅ Sprint 2
│   │   ├── init_schema.sql       ✅ Sprint 1 — admin INSERT removed
│   │   └── seed_admin.js         ✅ Sprint 1
│   ├── controllers/
│   │   ├── adminController.js    ✅ Sprint 3 — needs Phase 4 patch
│   │   ├── authController.js     ✅ Sprint 3
│   │   ├── paymentsController.js ⏳ Phase 2 — create now
│   │   └── sellerController.js   ✅ Sprint 3
│   ├── middleware/
│   │   ├── auth.js               ✅ Sprint 2
│   │   └── upload.js             ✅ Sprint 3
│   ├── routes/
│   │   ├── admin.js              ✅ Sprint 3
│   │   ├── auth.js               ✅ Sprint 3
│   │   ├── chat.js               ⏳ Stub
│   │   ├── listings.js           ⏳ Stub
│   │   ├── payments.js           ⏳ Stub — replace in Phase 3
│   │   ├── ratings.js            ⏳ Stub
│   │   └── seller.js             ✅ Sprint 3
│   ├── uploads/
│   │   └── .gitkeep              ✅ Sprint 3
│   ├── .env                      ✅ 10 keys
│   ├── package.json              ✅ axios added
│   └── server.js                 ✅ Sprint 2
```

---

## Live Route Surface (post Sprint 3)

| Method | Path | Auth |
|---|---|---|
| POST | /api/auth/register/buyer | None |
| POST | /api/auth/register/seller | None |
| POST | /api/auth/login | None |
| POST | /api/seller/upload-id | authenticateToken |
| GET | /api/admin/applications | authenticateToken |
| PUT | /api/admin/applications/:sellerId/approve | authenticateToken |
| PUT | /api/admin/applications/:sellerId/reject | authenticateToken |
| GET | /health | None |

---

## Immediate Task — Phase 2

Create backend/controllers/paymentsController.js with these seven exports:

1. initiateBuyerPayment (HTTP handler)
2. handleStkCallback (Daraja-facing, always returns 200)
3. initiateDepositPayment (internal function, not HTTP handler — called by adminController)
4. handleDepositCallback (Daraja-facing, always returns 200)
5. initiateB2cDisbursement (HTTP handler)
6. handleB2cResult (Daraja-facing, always returns 200)
7. queryPaymentStatus (HTTP handler)

Key column names to use in all DB queries:
- transactions PK: transaction_id
- deposit_records PK: deposit_id
- M-Pesa tracking: mpesa_checkout_request_id (for STK/B2C request ID), mpesa_receipt_number (for confirmed receipt)
- Timestamps: initiated_at (auto), completed_at (set on completion)
- deposit_records.deposit_type must always be supplied — no default exists