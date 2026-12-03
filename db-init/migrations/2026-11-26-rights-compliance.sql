-- No historic song is declared cleared automatically. Re-submit and review evidence.
CREATE TABLE rights_documents (
 id UUID PRIMARY KEY, owner_id INTEGER NOT NULL REFERENCES users(id), file_name TEXT NOT NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE tracks ADD COLUMN IF NOT EXISTS rights_clearance_type VARCHAR(30) CHECK(rights_clearance_type IN('full_cleared','in_house'));
ALTER TABLE tracks ADD COLUMN IF NOT EXISTS auth_doc_id UUID REFERENCES rights_documents(id);
ALTER TABLE tracks ADD COLUMN IF NOT EXISTS auth_doc_url TEXT;
ALTER TABLE tracks ADD COLUMN IF NOT EXISTS rights_attested_at TIMESTAMPTZ;
ALTER TABLE tracks ADD COLUMN IF NOT EXISTS rights_splits JSONB;
ALTER TABLE tracks ADD COLUMN IF NOT EXISTS rights_reviewed_at TIMESTAMPTZ;
ALTER TABLE tracks ADD COLUMN IF NOT EXISTS rights_reviewed_by INTEGER REFERENCES users(id);
CREATE TABLE rights_review_events (
 id BIGSERIAL PRIMARY KEY, track_id INTEGER NOT NULL REFERENCES tracks(id), actor_id INTEGER NOT NULL REFERENCES users(id),
 action VARCHAR(30) NOT NULL, auth_doc_id UUID REFERENCES rights_documents(id), declaration JSONB,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE royalty_splits ADD COLUMN IF NOT EXISTS right_type VARCHAR(30) NOT NULL DEFAULT 'legacy_unclassified'
 CHECK(right_type IN('copyright','related_rights','legacy_unclassified'));
ALTER TABLE royalty_splits DROP CONSTRAINT royalty_splits_pkey;
ALTER TABLE royalty_splits ADD PRIMARY KEY(song_id,user_id,right_type);
ALTER TABLE subscription_plans ADD COLUMN IF NOT EXISTS region_tier VARCHAR(20) NOT NULL DEFAULT 'tier_1' CHECK(region_tier IN('tier_1','tier_2','tier_3'));
ALTER TABLE subscription_plans ADD COLUMN IF NOT EXISTS max_concurrent_streams INTEGER NOT NULL DEFAULT 1 CHECK(max_concurrent_streams BETWEEN 1 AND 100);
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS region_tier VARCHAR(20) NOT NULL DEFAULT 'tier_1';
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS max_concurrent_streams INTEGER NOT NULL DEFAULT 1 CHECK(max_concurrent_streams BETWEEN 1 AND 100);
ALTER TABLE license_orders ADD COLUMN IF NOT EXISTS region_tier VARCHAR(20) NOT NULL DEFAULT 'tier_1';
ALTER TABLE license_orders ADD COLUMN IF NOT EXISTS max_concurrent_streams INTEGER NOT NULL DEFAULT 1 CHECK(max_concurrent_streams BETWEEN 1 AND 10000);
ALTER TABLE license_orders ADD COLUMN IF NOT EXISTS platform_fee_rate NUMERIC(7,6);
UPDATE license_orders SET platform_fee_rate=platform_fee::numeric/price WHERE platform_fee_rate IS NULL;
ALTER TABLE license_orders ALTER COLUMN platform_fee_rate SET NOT NULL;
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS platform_fee_rate NUMERIC(7,6);
-- Derive old rates from the actual historical split, rather than relabel 30% as 40%.
UPDATE transactions SET platform_fee_rate=CASE WHEN amount>0 THEN platform_fee/amount ELSE 0 END WHERE platform_fee_rate IS NULL;
ALTER TABLE transactions ALTER COLUMN platform_fee_rate SET NOT NULL;
CREATE FUNCTION snapshot_transaction_fee() RETURNS TRIGGER AS $$
BEGIN
 IF TG_OP='INSERT' AND NEW.platform_fee_rate IS NULL THEN
  NEW.platform_fee_rate:=CASE WHEN NEW.amount>0 THEN NEW.platform_fee/NEW.amount ELSE 0 END;
 ELSIF TG_OP='UPDATE' AND (NEW.platform_fee_rate IS DISTINCT FROM OLD.platform_fee_rate OR
     NEW.platform_fee IS DISTINCT FROM OLD.platform_fee OR NEW.amount IS DISTINCT FROM OLD.amount OR NEW.artist_revenue IS DISTINCT FROM OLD.artist_revenue) THEN
  RAISE EXCEPTION 'Financial transaction snapshot is immutable';
 END IF;
 RETURN NEW;
END; $$ LANGUAGE plpgsql;
CREATE TRIGGER immutable_transaction_fee BEFORE INSERT OR UPDATE ON transactions FOR EACH ROW EXECUTE FUNCTION snapshot_transaction_fee();
ALTER TABLE transactions ADD CONSTRAINT valid_fee_rate CHECK(platform_fee_rate BETWEEN 0 AND 1);
ALTER TABLE payouts ADD COLUMN IF NOT EXISTS payment_ref VARCHAR(255);
UPDATE payouts SET payment_ref=payment_reference WHERE payment_ref IS NULL;
ALTER TABLE payouts ADD COLUMN IF NOT EXISTS recorded_at TIMESTAMPTZ;
ALTER TABLE payouts ADD COLUMN IF NOT EXISTS recorded_by INTEGER REFERENCES users(id);
UPDATE payouts SET recorded_at=paid_at WHERE status='paid' AND recorded_at IS NULL;
ALTER TABLE playback_sessions ADD COLUMN IF NOT EXISTS device_id UUID;
CREATE TABLE active_stream_leases (
 user_id INTEGER NOT NULL REFERENCES users(id), device_id UUID NOT NULL,
 playback_id UUID NOT NULL REFERENCES playback_sessions(id), track_id INTEGER NOT NULL REFERENCES tracks(id),
 license_order_id INTEGER REFERENCES license_orders(id), subscription_id INTEGER REFERENCES subscriptions(id),
 expires_at TIMESTAMPTZ NOT NULL, PRIMARY KEY(user_id,device_id),
 CHECK((license_order_id IS NOT NULL)::int+(subscription_id IS NOT NULL)::int=1)
);
CREATE INDEX active_stream_expiry ON active_stream_leases(expires_at);
