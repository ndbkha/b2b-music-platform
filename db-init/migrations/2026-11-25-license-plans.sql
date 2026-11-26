-- Additive MVP upgrade. Legacy per-track subscriptions and certificates remain valid.
CREATE TABLE IF NOT EXISTS subscription_plans (
    id SERIAL PRIMARY KEY, code VARCHAR(40) UNIQUE NOT NULL, name VARCHAR(100) NOT NULL,
    price BIGINT NOT NULL CHECK(price >= 0), duration_months INTEGER NOT NULL CHECK(duration_months BETWEEN 1 AND 36),
    track_limit INTEGER CHECK(track_limit > 0), quote_required BOOLEAN NOT NULL DEFAULT FALSE,
    active BOOLEAN NOT NULL DEFAULT TRUE, platform_fee_bps INTEGER NOT NULL DEFAULT 4000 CHECK(platform_fee_bps BETWEEN 0 AND 4000)
);
INSERT INTO subscription_plans(code,name,price,duration_months,track_limit,quote_required) VALUES
 ('starter','Starter',1500000,12,10,FALSE), ('business','Business',4200000,12,10,FALSE),
 ('enterprise','Enterprise',7200000,12,10,FALSE), ('project','Project — báo giá riêng',500000,1,1,TRUE)
ON CONFLICT(code) DO NOTHING;

CREATE TABLE IF NOT EXISTS license_orders (
    id SERIAL PRIMARY KEY, order_code VARCHAR(64) UNIQUE NOT NULL, user_id INTEGER NOT NULL REFERENCES users(id),
    sub_id INTEGER NOT NULL REFERENCES subscription_plans(id), plan_name VARCHAR(100) NOT NULL,
    price BIGINT NOT NULL CHECK(price > 0), duration_months INTEGER NOT NULL,
    business_name VARCHAR(255) NOT NULL, tax_code VARCHAR(20) NOT NULL, business_address TEXT NOT NULL,
    area_m2 NUMERIC NOT NULL CHECK(area_m2 > 0), locations JSONB NOT NULL,
    track_limit INTEGER, terms_version VARCHAR(40) NOT NULL, accepted_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    intent_hash VARCHAR(64) NOT NULL, idempotency_key UUID NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK(status IN('PENDING','ACTIVE','EXPIRED','REVOKED')),
    start_date TIMESTAMPTZ, end_date TIMESTAMPTZ, paid_at TIMESTAMPTZ,
    platform_fee BIGINT NOT NULL, royalty_pool BIGINT NOT NULL, pdf_url TEXT,
    renewal_of INTEGER REFERENCES license_orders(id), created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id,idempotency_key), CHECK(platform_fee + royalty_pool = price)
);
CREATE INDEX IF NOT EXISTS idx_license_orders_access ON license_orders(user_id,status,end_date);
CREATE TABLE IF NOT EXISTS license_order_tracks (
    license_order_id INTEGER NOT NULL REFERENCES license_orders(id), track_id INTEGER NOT NULL REFERENCES tracks(id),
    title VARCHAR(255) NOT NULL, artist_name VARCHAR(255) NOT NULL, PRIMARY KEY(license_order_id,track_id)
);

ALTER TABLE transactions ALTER COLUMN subscription_id DROP NOT NULL;
ALTER TABLE transactions ALTER COLUMN track_id DROP NOT NULL;
ALTER TABLE transactions ALTER COLUMN artist_id DROP NOT NULL;
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS license_order_id INTEGER UNIQUE REFERENCES license_orders(id);
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS pdf_url TEXT;
ALTER TABLE transactions DROP CONSTRAINT IF EXISTS transactions_status_check;
ALTER TABLE transactions ADD CONSTRAINT transactions_status_check CHECK(status IN('PENDING','ACTIVE','EXPIRED','REVOKED','SUCCESS','FAILED'));
ALTER TABLE certificates ALTER COLUMN subscription_id DROP NOT NULL;
ALTER TABLE certificates ALTER COLUMN track_id DROP NOT NULL;
ALTER TABLE certificates ADD COLUMN IF NOT EXISTS license_order_id INTEGER UNIQUE REFERENCES license_orders(id);

CREATE TABLE IF NOT EXISTS playback_sessions (
    id UUID PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), track_id INTEGER NOT NULL REFERENCES tracks(id),
    started_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS play_logs (
    id BIGSERIAL PRIMARY KEY, playback_id UUID UNIQUE NOT NULL REFERENCES playback_sessions(id),
    song_id INTEGER NOT NULL REFERENCES tracks(id), client_id INTEGER NOT NULL REFERENCES users(id),
    played_seconds NUMERIC NOT NULL CHECK(played_seconds > 30), played_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_play_logs_cap ON play_logs(client_id,song_id,played_at);
CREATE TABLE IF NOT EXISTS royalty_splits (
    song_id INTEGER NOT NULL REFERENCES tracks(id), user_id INTEGER NOT NULL REFERENCES users(id),
    share_bps INTEGER NOT NULL CHECK(share_bps > 0 AND share_bps <= 10000), PRIMARY KEY(song_id,user_id)
);
CREATE TABLE IF NOT EXISTS royalty_periods (
    period_month VARCHAR(7) PRIMARY KEY, collected_amount BIGINT NOT NULL, platform_fee BIGINT NOT NULL,
    royalty_pool BIGINT NOT NULL, total_valid_plays BIGINT NOT NULL, unallocated_amount BIGINT NOT NULL,
    tax_bps INTEGER NOT NULL CHECK(tax_bps BETWEEN 0 AND 10000), minimum_payout BIGINT NOT NULL,
    allocation JSONB NOT NULL, created_by INTEGER NOT NULL REFERENCES users(id), created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS payouts (
    id SERIAL PRIMARY KEY, artist_id INTEGER NOT NULL REFERENCES users(id), period_month VARCHAR(7) NOT NULL REFERENCES royalty_periods(period_month),
    total_valid_plays BIGINT NOT NULL, gross_amount BIGINT NOT NULL, platform_fee BIGINT NOT NULL DEFAULT 0,
    tax_withheld BIGINT NOT NULL, net_amount BIGINT NOT NULL, eligible BOOLEAN NOT NULL,
    status VARCHAR(10) NOT NULL DEFAULT 'pending' CHECK(status IN('pending','paid')), payment_reference VARCHAR(255),
    paid_at TIMESTAMPTZ, UNIQUE(artist_id,period_month), CHECK(gross_amount - tax_withheld = net_amount)
);
