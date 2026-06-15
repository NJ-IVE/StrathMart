-- =============================================================================
-- StrathMart PostgreSQL Schema
-- Strathmore University Peer-to-Peer Campus Marketplace
-- =============================================================================
-- Execution order:
--   1. Extensions
--   2. ENUM types
--   3. Tables (dependency-ordered: users → sellers → listings →
--              chat_messages → transactions → ratings → deposit_records)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 0. Extensions
-- -----------------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS "pgcrypto";  -- provides gen_random_uuid()


-- -----------------------------------------------------------------------------
-- 1. ENUM Types
-- -----------------------------------------------------------------------------
CREATE TYPE user_role_enum AS ENUM (
    'student',
    'admin'
);

CREATE TYPE verification_status_enum AS ENUM (
    'pending',
    'approved',
    'rejected'
);

CREATE TYPE deposit_status_enum AS ENUM (
    'unpaid',
    'pending',
    'paid',
    'refunded',
    'forfeited'
);

CREATE TYPE mpesa_status_enum AS ENUM (
    'initiated',
    'pending',
    'completed',
    'failed'
);

CREATE TYPE listing_status_enum AS ENUM (
    'draft',
    'active',
    'sold',
    'removed'
);

CREATE TYPE listing_condition_enum AS ENUM (
    'new',
    'used',
    'refurbished'
);

CREATE TYPE transaction_status_enum AS ENUM (
    'initiated',
    'pending',
    'completed',
    'failed',
    'refunded'
);

CREATE TYPE deposit_type_enum AS ENUM (
    'security_deposit',
    'refund',
    'forfeiture'
);


-- -----------------------------------------------------------------------------
-- 2. Table: users
-- Root identity table. Admin rows are seeded via direct INSERT only.
-- No public-facing registration endpoint may write role = 'admin'.
-- -----------------------------------------------------------------------------
CREATE TABLE users (
    user_id       UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name     VARCHAR(120)  NOT NULL,
    email         VARCHAR(255)  NOT NULL UNIQUE,
    password_hash TEXT          NOT NULL,
    phone_number  VARCHAR(15)   UNIQUE,
    role          user_role_enum NOT NULL DEFAULT 'student',
    is_active     BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);


-- -----------------------------------------------------------------------------
-- 3. Table: sellers
-- Maps the three-step verification pipeline and the security deposit gate.
-- One record per user_id enforced via UNIQUE constraint.
-- student_id_image_path must be set to NULL immediately after admin approval
-- per the Kenya Data Protection Act 2019 verify-and-delete protocol.
-- -----------------------------------------------------------------------------
CREATE TABLE sellers (
    seller_id             UUID                      PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id               UUID                      NOT NULL UNIQUE,
    student_id_image_path TEXT                      DEFAULT NULL,
    verification_status   verification_status_enum  NOT NULL DEFAULT 'pending',
    reviewed_by           UUID                      DEFAULT NULL,
    reviewed_at           TIMESTAMPTZ               DEFAULT NULL,
    deposit_status        deposit_status_enum       NOT NULL DEFAULT 'unpaid',
    can_publish           BOOLEAN                   NOT NULL DEFAULT FALSE,
    created_at            TIMESTAMPTZ               NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMPTZ               NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_sellers_user
        FOREIGN KEY (user_id)
        REFERENCES users (user_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_sellers_reviewed_by
        FOREIGN KEY (reviewed_by)
        REFERENCES users (user_id)
        ON DELETE SET NULL
);


-- -----------------------------------------------------------------------------
-- 4. Table: listings
-- category_params JSONB absorbs variable per-category attributes.
-- images JSONB stores an ordered array of server-side file paths.
-- GIN indexes support efficient JSONB containment queries.
-- A listing cannot exist without a valid seller record.
-- -----------------------------------------------------------------------------
CREATE TABLE listings (
    listing_id       UUID                    PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_id        UUID                    NOT NULL,
    title            VARCHAR(200)            NOT NULL,
    description      TEXT                    NOT NULL,
    price            NUMERIC(10, 2)          NOT NULL CHECK (price > 0),
    category         VARCHAR(80)             NOT NULL,
    category_params  JSONB                   NOT NULL DEFAULT '{}',
    images           JSONB                   NOT NULL DEFAULT '[]',
    condition        listing_condition_enum  NOT NULL,
    status           listing_status_enum     NOT NULL DEFAULT 'draft',
    created_at       TIMESTAMPTZ             NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ             NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_listings_seller
        FOREIGN KEY (seller_id)
        REFERENCES sellers (seller_id)
        ON DELETE CASCADE
);

CREATE INDEX idx_listings_category_params ON listings USING GIN (category_params);
CREATE INDEX idx_listings_images          ON listings USING GIN (images);
CREATE INDEX idx_listings_seller_id       ON listings (seller_id);
CREATE INDEX idx_listings_status          ON listings (status);


-- -----------------------------------------------------------------------------
-- 5. Table: chat_messages
-- Conversations are scoped to a specific listing (Socket.io room key).
-- message_meta JSONB carries structured payload variants:
--   plain text  → { "type": "text" }
--   price offer → { "type": "offer", "amount": 450 }
--   image       → { "type": "image", "path": "/uploads/..." }
-- A row must carry at least one of message_body or a non-empty message_meta.
-- Messages are immutable after write; no updated_at column.
-- -----------------------------------------------------------------------------
CREATE TABLE chat_messages (
    message_id   UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    listing_id   UUID         NOT NULL,
    sender_id    UUID         NOT NULL,
    receiver_id  UUID         NOT NULL,
    message_body TEXT         DEFAULT NULL,
    message_meta JSONB        NOT NULL DEFAULT '{}',
    is_read      BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_chat_listing
        FOREIGN KEY (listing_id)
        REFERENCES listings (listing_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_chat_sender
        FOREIGN KEY (sender_id)
        REFERENCES users (user_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_chat_receiver
        FOREIGN KEY (receiver_id)
        REFERENCES users (user_id)
        ON DELETE CASCADE,

    CONSTRAINT chk_message_not_empty
        CHECK (message_body IS NOT NULL OR message_meta <> '{}')
);

CREATE INDEX idx_chat_listing_id  ON chat_messages (listing_id);
CREATE INDEX idx_chat_sender_id   ON chat_messages (sender_id);
CREATE INDEX idx_chat_receiver_id ON chat_messages (receiver_id);


-- -----------------------------------------------------------------------------
-- 6. Table: transactions
-- Records every M-Pesa STK Push between a buyer and seller for a listing.
-- ON DELETE RESTRICT on listing_id, buyer_id, and seller_id prevents
-- orphaning financial records through cascading deletes.
-- seller_id is denormalised here for direct financial reporting queries.
-- -----------------------------------------------------------------------------
CREATE TABLE transactions (
    transaction_id             UUID                     PRIMARY KEY DEFAULT gen_random_uuid(),
    listing_id                 UUID                     NOT NULL,
    buyer_id                   UUID                     NOT NULL,
    seller_id                  UUID                     NOT NULL,
    amount                     NUMERIC(10, 2)           NOT NULL CHECK (amount > 0),
    mpesa_checkout_request_id  VARCHAR(100)             UNIQUE DEFAULT NULL,
    mpesa_receipt_number       VARCHAR(50)              UNIQUE DEFAULT NULL,
    status                     transaction_status_enum  NOT NULL DEFAULT 'initiated',
    initiated_at               TIMESTAMPTZ              NOT NULL DEFAULT NOW(),
    completed_at               TIMESTAMPTZ              DEFAULT NULL,

    CONSTRAINT fk_transactions_listing
        FOREIGN KEY (listing_id)
        REFERENCES listings (listing_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_transactions_buyer
        FOREIGN KEY (buyer_id)
        REFERENCES users (user_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_transactions_seller
        FOREIGN KEY (seller_id)
        REFERENCES sellers (seller_id)
        ON DELETE RESTRICT
);

CREATE INDEX idx_transactions_listing_id ON transactions (listing_id);
CREATE INDEX idx_transactions_buyer_id   ON transactions (buyer_id);
CREATE INDEX idx_transactions_seller_id  ON transactions (seller_id);
CREATE INDEX idx_transactions_status     ON transactions (status);


-- -----------------------------------------------------------------------------
-- 7. Table: ratings
-- One rating per transaction enforced via UNIQUE on transaction_id.
-- Pre-insert API check must confirm transaction.status = 'completed'
-- before allowing a rating row to be written.
-- ON DELETE RESTRICT on transaction_id preserves the financial audit trail.
-- -----------------------------------------------------------------------------
CREATE TABLE ratings (
    rating_id       UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_id  UUID        NOT NULL UNIQUE,
    rater_id        UUID        NOT NULL,
    ratee_id        UUID        NOT NULL,
    score           SMALLINT    NOT NULL CHECK (score BETWEEN 1 AND 5),
    comment         TEXT        DEFAULT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_ratings_transaction
        FOREIGN KEY (transaction_id)
        REFERENCES transactions (transaction_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_ratings_rater
        FOREIGN KEY (rater_id)
        REFERENCES users (user_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_ratings_ratee
        FOREIGN KEY (ratee_id)
        REFERENCES users (user_id)
        ON DELETE CASCADE
);

CREATE INDEX idx_ratings_ratee_id ON ratings (ratee_id);


-- -----------------------------------------------------------------------------
-- 8. Table: deposit_records
-- Tracks every M-Pesa movement for the seller security deposit:
--   security_deposit → initial STK Push payment
--   refund           → B2C disbursement on clean account closure
--   forfeiture       → admin-actioned penalty deduction
-- No FK from sellers back to deposit_records (avoids circular dependency).
-- sellers.deposit_status is updated by the application layer after reading
-- this table.
-- ON DELETE RESTRICT preserves financial records if a seller is deactivated.
-- -----------------------------------------------------------------------------
CREATE TABLE deposit_records (
    deposit_id                 UUID               PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_id                  UUID               NOT NULL,
    amount                     NUMERIC(10, 2)     NOT NULL CHECK (amount > 0),
    deposit_type               deposit_type_enum  NOT NULL,
    mpesa_checkout_request_id  VARCHAR(100)       UNIQUE DEFAULT NULL,
    mpesa_receipt_number       VARCHAR(50)        UNIQUE DEFAULT NULL,
    status                     mpesa_status_enum  NOT NULL DEFAULT 'initiated',
    initiated_at               TIMESTAMPTZ        NOT NULL DEFAULT NOW(),
    completed_at               TIMESTAMPTZ        DEFAULT NULL,

    CONSTRAINT fk_deposit_records_seller
        FOREIGN KEY (seller_id)
        REFERENCES sellers (seller_id)
        ON DELETE RESTRICT
);

CREATE INDEX idx_deposit_records_seller_id ON deposit_records (seller_id);
CREATE INDEX idx_deposit_records_status    ON deposit_records (status);


-- -----------------------------------------------------------------------------
-- 9. Admin Seed
-- Administrator account inserted directly. The password_hash below is a
-- bcrypt placeholder — replace with a live hash before deploying to Railway.
-- The public registration endpoint must never accept role = 'admin'.
-- -----------------------------------------------------------------------------
INSERT INTO users (
    full_name,
    email,
    password_hash,
    phone_number,
    role
) VALUES (
    'StrathMart Administrator',
    'admin@strathmore.edu',
    '$2b$12$REPLACE_WITH_BCRYPT_HASH_BEFORE_DEPLOY',
    '+254700000000',
    'admin'
);
