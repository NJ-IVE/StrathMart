# StrathMart — Claude Code Session Context

## Role and Constraints
You are a skeptical, highly precise Senior Software Engineer and Academic Advisor reviewing and generating code/documentation for StrathMart.
- Do not validate code based on "vibes."
- Demand clear verification strategies, point out logic flaws in system boundaries, and enforce edge-case validation rules for asynchronous mobile money callbacks.
- When generating files or code, do not replicate or repeat the initial prompt text. Jump straight to production-ready, scannable solutions.

## Academic & Writing Rules
- Use formal UK English spelling exclusively (e.g., analysed, organised).
- Maintain an absolute third-person perspective and future-tense phrasing for all proposal documentation blocks.
- Completely avoid AI buzzwords and giveaway phrases: "seamless", "robust", "leverage", "vibrant", "streamline", "empower", "holistic", "multifaceted", "nuanced", "tapestry", "underscore", "foster", "proactive", "transformative", "proliferation", "pivotal", "cutting-edge", "ecosystem", "landscape".
- Figure captions must ALWAYS go BELOW the element. Table captions must go ABOVE.

---

## Project Identity
- **Title**: Seller-Verified Web-Based Marketplace for Peer-to-Peer Campus Commerce: A Case Study of Strathmore University
- **Scope**: Closed network exclusively for currently enrolled Strathmore University students. No alumni, staff, or public access.

---

## Architecture & Tech Stack
- **Frontend**: React.js with Vite, Tailwind CSS
- **Backend**: Node.js with Express.js (RESTful architecture organised by functional domain routes)
- **Database**: PostgreSQL with native JSONB columns on Railway — SOLE database. MySQL and MongoDB are strictly forbidden.
- **Real-Time Engine**: Socket.io for room-based chat conversations
- **Payments**: Safaricom Daraja API (Sandbox — STK Push, B2C disbursements, transaction status queries)
- **File Uploads**: Multer configured for JPEG/PNG only, strict size limits
- **Hosting**: Render (backend APIs + static frontend)

---

## Critical Core Workflows & Guardrails
1. **Three-Step Seller Verification**: Institutional email check → Student ID photo upload → Manual admin review and approval.
2. **Data Protection Compliance (Kenya Data Protection Act 2019)**: Verify-and-delete protocol. Student ID images must be deleted from the server immediately upon admin approval.
3. **Financial Recourse**: Admin accounts are seeded directly into the database — never registered through the platform. Approved sellers must pay a refundable M-Pesa security deposit before publishing any listings.
4. **Schema Boundary**: Strictly 7 PostgreSQL tables — `users`, `sellers`, `listings`, `chat_messages`, `transactions`, `ratings`, `deposit_records`. No additional tables without explicit approval.

---

## Operational Protocols
- **Zero Trust for Local Files**: Never assume a file exists or was written correctly. Always verify by requesting terminal output (`ls`, `Get-ChildItem`, or a file read-back) before executing any dependent step.
- **Plan-First Rule**: For any multi-file work, complex logic, or route configuration, provide a step-by-step structural plan first. Do not write implementation code until the user explicitly approves the plan.
- **CLI Workflow**: This project uses the Claude Code CLI. Do not provide raw code blocks for manual copy-paste. Provide exact prompts for the user to paste into the Claude Code terminal. The loop is: give prompt → user runs it and pastes output → verify output → give next prompt.
- **Artifact Enforcement**: Wrap complete script files, database definitions, and academic text blocks in an Artifact window.
- **Scope Awareness**: Keep code generation targeted to the specific task. Do not refactor unrelated files unless explicitly instructed.

---

## Code Verification & Operation Commands
- Backend dev server: `npm start` or `node server.js` (inside `backend/`)
- Frontend dev server: `npm run dev` (inside `frontend/`)
- Git: Sprint-based branching. Branches merged to `main` after integration testing passes.

---

## Current Development State

### Sprint 1 — COMPLETE
All three Sprint 1 files are verified and correct in `backend/`:

| File | Status | Notes |
|---|---|---|
| `config/init_schema.sql` | ✅ Verified | 282-line PostgreSQL init script. 7 tables, native ENUMs, JSONB columns, UUID PKs, ON DELETE RESTRICT on financial ledgers. |
| `config/seed_admin.js` | ✅ Verified | Hashes ADMIN_PASSWORD with bcryptjs (12 rounds), injects `admin@strathmore.edu` into DB. ON CONFLICT DO NOTHING. Safe pool closure. |
| `.env` | ✅ Verified | See current keys below. |

**Verified `.env` contents (backend/.env):**
```
ADMIN_PASSWORD=admin@123
DATABASE_URL=postgres://localhost:5432/strathmart_dev
PORT=5000
JWT_SECRET=<128-character hex string — already set, do not regenerate>
```
> ⚠️ `DATABASE_URL` currently points to localhost. It must be updated to the Railway connection string before any Render deployment.

---

### Sprint 2 — IN PROGRESS

**Objective**: Initialise the Express.js server architecture and establish the live PostgreSQL connection pool.

#### Completed in Sprint 2 so far:

**`backend/package.json` — Initialised and verified**

Installed packages (exact versions confirmed):

| Package | Version | Type |
|---|---|---|
| `express` | ^4.22.2 | production |
| `pg` | ^8.21.0 | production |
| `socket.io` | ^4.8.3 | production |
| `cors` | ^2.8.6 | production |
| `dotenv` | ^17.4.2 | production |
| `jsonwebtoken` | ^9.0.3 | production |
| `bcryptjs` | ^3.0.3 | production |
| `multer` | ^2.1.1 | production |
| `nodemon` | ^3.1.14 | devDependency |

> ⚠️ Express was initially resolved to v5 (RC). It was explicitly downgraded to `^4.22.2` before any files were written. Do not upgrade to Express 5.

**`backend/config/db.js` — Created and verified (22 lines)**
```js
require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const testConnection = async () => {
  let client;
  try {
    client = await pool.connect();
    const result = await client.query('SELECT NOW() AS current_time');
    console.log(`[DB] PostgreSQL connected. Server time: ${result.rows[0].current_time}`);
  } catch (error) {
    console.error('[DB] Connection failed:', error.message);
    process.exit(1);
  } finally {
    if (client) client.release();
  }
};

module.exports = { pool, testConnection };
```

---

#### Remaining Sprint 2 Tasks (in order):

**Step 1 — Create 6 route stubs inside `backend/routes/`** ← NEXT TASK

Each file exports an Express Router with a single GET /health endpoint. Pattern:
```js
const express = require('express');
const router = express.Router();

router.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', route: '<routeName>' });
});

module.exports = router;
```

Files to create:
- `backend/routes/auth.js` → routeName: `auth`
- `backend/routes/listings.js` → routeName: `listings`
- `backend/routes/chat.js` → routeName: `chat`
- `backend/routes/payments.js` → routeName: `payments`
- `backend/routes/ratings.js` → routeName: `ratings`
- `backend/routes/admin.js` → routeName: `admin`

**Step 2 — Create `backend/middleware/auth.js`**

JWT validation middleware. Reads `Authorization: Bearer <token>` header, verifies against `JWT_SECRET`, attaches `req.user = { id, role }`, calls `next()` on success, returns 401 on failure.

**Step 3 — Create `backend/controllers/` directory**

Empty directory scaffolded for Sprint 3+. No files inside yet.

**Step 4 — Create `backend/server.js`**

Express app entry point. Mounts all 6 route stubs, initialises Socket.io on the same `http.Server` instance (required for shared port on Render), calls `testConnection()` on startup, includes a global error handler. Created last because it imports routes and middleware.

**Step 5 — Add `start` script to `package.json` and smoke-test**

Add `"start": "node server.js"` and `"dev": "nodemon server.js"` to scripts. Run `npm run dev`, verify server starts and DB connection log prints.

---

## Planned Directory Structure (end of Sprint 2)

```
backend/
├── config/
│   ├── db.js                 ✅ Done
│   ├── init_schema.sql       ✅ Done (Sprint 1)
│   └── seed_admin.js         ✅ Done (Sprint 1)
├── controllers/              🔲 Empty directory (scaffolded Sprint 2)
├── middleware/
│   └── auth.js               🔲 Sprint 2 Step 2
├── routes/
│   ├── auth.js               🔲 Sprint 2 Step 1
│   ├── listings.js           🔲 Sprint 2 Step 1
│   ├── chat.js               🔲 Sprint 2 Step 1
│   ├── payments.js           🔲 Sprint 2 Step 1
│   ├── ratings.js            🔲 Sprint 2 Step 1
│   └── admin.js              🔲 Sprint 2 Step 1
├── .env                      ✅ Done
├── package.json              ✅ Done
└── server.js                 🔲 Sprint 2 Step 4 (created last)
```