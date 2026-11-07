-- ============================================================================
-- FILE: ./db-init/init.sql
-- DỰ ÁN: NỀN TẢNG CẤP PHÉP ÂM NHẠC THƯƠNG MẠI B2B (MUSIC FOR BUSINESS)
-- PHỤ TRÁCH: LMK (Auth, Core DB & API Lead)
-- MÔ TẢ: Khởi tạo Schema (12 bảng, 1 hàm tự động, 1 View) khi chạy Docker
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

DROP VIEW IF EXISTS v_monthly_track_revenues;
DROP FUNCTION IF EXISTS fn_sync_subscription_lifecycle();
DROP TABLE IF EXISTS play_histories CASCADE;
DROP TABLE IF EXISTS certificates CASCADE;
DROP TABLE IF EXISTS transactions CASCADE;
DROP TABLE IF EXISTS subscriptions CASCADE;
DROP TABLE IF EXISTS cart_items CASCADE;
DROP TABLE IF EXISTS playlist_tracks CASCADE;
DROP TABLE IF EXISTS playlists CASCADE;
DROP TABLE IF EXISTS tracks CASCADE;
DROP TABLE IF EXISTS pricing_tiers CASCADE;
DROP TABLE IF EXISTS password_reset_tokens CASCADE;
DROP TABLE IF EXISTS refresh_tokens CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- ============================================================================
-- 1. BẢNG USERS (Role: ADMIN | ARTIST | BUSINESS; Mặc định is_active = TRUE)
-- ============================================================================
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('ADMIN', 'ARTIST', 'BUSINESS')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    -- Thông tin dành cho Khách hàng Doanh nghiệp (BUSINESS)
    business_name VARCHAR(255),
    tax_code VARCHAR(50),
    business_address TEXT,

    -- Thông tin dành cho Nghệ sĩ (ARTIST)
    artist_name VARCHAR(255),
    bank_name VARCHAR(100),
    bank_account_number VARCHAR(100),

    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_email ON users(email);

-- ============================================================================
-- 2. BẢNG REFRESH_TOKENS (Quản lý phiên HttpOnly Cookie 7d & Token Rotation)
-- ============================================================================
CREATE TABLE refresh_tokens (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(255) UNIQUE NOT NULL,
    user_agent TEXT,
    ip_address VARCHAR(64),
    is_revoked BOOLEAN NOT NULL DEFAULT FALSE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_refresh_tokens_user_id ON refresh_tokens(user_id);
CREATE INDEX idx_refresh_tokens_hash ON refresh_tokens(token_hash);

-- ============================================================================
-- 3. BẢNG PASSWORD_RESET_TOKENS (Quản lý mã khôi phục mật khẩu hạn 15 phút)
-- ============================================================================
CREATE TABLE password_reset_tokens (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(255) UNIQUE NOT NULL,
    is_used BOOLEAN NOT NULL DEFAULT FALSE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_pwd_reset_user_id ON password_reset_tokens(user_id);
CREATE INDEX idx_pwd_reset_hash ON password_reset_tokens(token_hash);

-- ============================================================================
-- 4. BẢNG PRICING_TIERS (4 thứ hạng giá chuẩn - Admin có thể sửa qua API)
-- ============================================================================
CREATE TABLE pricing_tiers (
    id SERIAL PRIMARY KEY,
    tier_code VARCHAR(50) UNIQUE NOT NULL, -- 'BASIC', 'STANDARD', 'TRENDING', 'HIT'
    tier_name VARCHAR(100) NOT NULL,
    base_price NUMERIC(12, 2) NOT NULL CHECK (base_price >= 0),
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- 5. BẢNG TRACKS (Quản lý bản nhạc, Điệp khúc 10-15s, Lý do từ chối & Giá)
-- ============================================================================
CREATE TABLE tracks (
    id SERIAL PRIMARY KEY,
    artist_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    tier_id INTEGER NOT NULL REFERENCES pricing_tiers(id) ON DELETE RESTRICT,
    title VARCHAR(255) NOT NULL,
    artist_name VARCHAR(255) NOT NULL,
    genre VARCHAR(100) DEFAULT 'Acoustic / Lofi',
    duration_seconds INTEGER NOT NULL DEFAULT 0 CHECK (duration_seconds >= 0),

    -- Cấu hình nghe thử 10-15s đoạn điệp khúc (Chorus Preview)
    preview_start_seconds INTEGER NOT NULL DEFAULT 30 CHECK (preview_start_seconds >= 0),
    preview_duration_seconds INTEGER NOT NULL DEFAULT 15 CHECK (preview_duration_seconds BETWEEN 10 AND 15),

    -- Giá theo hạng, % giảm giá và giá bán thực tế hiện hành
    base_monthly_price NUMERIC(12, 2) NOT NULL DEFAULT 100000.00 CHECK (base_monthly_price >= 0),
    discount_percent NUMERIC(5, 2) NOT NULL DEFAULT 0.00 CHECK (discount_percent >= 0 AND discount_percent <= 100),
    current_monthly_price NUMERIC(12, 2) NOT NULL DEFAULT 100000.00 CHECK (current_monthly_price >= 0),

    file_path VARCHAR(500) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
    rejection_reason TEXT,
    total_plays INTEGER NOT NULL DEFAULT 0 CHECK (total_plays >= 0),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_tracks_artist_id ON tracks(artist_id);
CREATE INDEX idx_tracks_status ON tracks(status);
CREATE INDEX idx_tracks_search ON tracks(title, artist_name);

-- ============================================================================
-- 6. BẢNG PLAYLISTS (Danh sách phát nhạc của khách hàng B2B)
-- ============================================================================
CREATE TABLE playlists (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_playlists_user_id ON playlists(user_id);

-- ============================================================================
-- 7. BẢNG PLAYLIST_TRACKS (Các bản nhạc nằm trong từng Playlist)
-- ============================================================================
CREATE TABLE playlist_tracks (
    id SERIAL PRIMARY KEY,
    playlist_id INTEGER NOT NULL REFERENCES playlists(id) ON DELETE CASCADE,
    track_id INTEGER NOT NULL REFERENCES tracks(id) ON DELETE CASCADE,
    position INTEGER NOT NULL DEFAULT 1 CHECK (position >= 1),
    added_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_playlist_track UNIQUE (playlist_id, track_id)
);

CREATE INDEX idx_playlist_tracks_playlist_id ON playlist_tracks(playlist_id);

-- ============================================================================
-- 8. BẢNG CART_ITEMS (Giỏ hàng lưu trên Server đồng bộ đa thiết bị cho B2B)
-- ============================================================================
CREATE TABLE cart_items (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    track_id INTEGER NOT NULL REFERENCES tracks(id) ON DELETE CASCADE,
    months INTEGER NOT NULL DEFAULT 1 CHECK (months BETWEEN 1 AND 12),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_user_track_cart UNIQUE (user_id, track_id)
);

CREATE INDEX idx_cart_items_user_id ON cart_items(user_id);

-- ============================================================================
-- 9. BẢNG SUBSCRIPTIONS (Mua 1..12 gói tháng, tự kích hoạt từng tháng & Khóa giá)
-- ============================================================================
CREATE TABLE subscriptions (
    id SERIAL PRIMARY KEY,
    order_batch_code VARCHAR(64) NOT NULL,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    track_id INTEGER NOT NULL REFERENCES tracks(id) ON DELETE RESTRICT,
    package_name VARCHAR(255) NOT NULL,
    month_cycle INTEGER NOT NULL DEFAULT 1 CHECK (month_cycle >= 1),
    total_months INTEGER NOT NULL DEFAULT 1 CHECK (total_months >= 1),

    -- GIÁ KHÓA TẠI THỜI ĐIỂM MUA: Bất biến suốt 12 tháng dù bản nhạc đổi giá
    locked_price NUMERIC(12, 2) NOT NULL CHECK (locked_price >= 0),

    status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'ACTIVE', 'EXPIRED')),
    auto_activate BOOLEAN NOT NULL DEFAULT TRUE,
    start_date TIMESTAMP WITH TIME ZONE NOT NULL,
    end_date TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_subscriptions_user_track ON subscriptions(user_id, track_id);
CREATE INDEX idx_subscriptions_status_dates ON subscriptions(status, start_date, end_date);
CREATE INDEX idx_subscriptions_batch ON subscriptions(order_batch_code);

-- ============================================================================
-- 10. BẢNG TRANSACTIONS (Hạch toán doanh thu 70-30 cho Nghệ sĩ theo TỪNG THÁNG)
-- ============================================================================
CREATE TABLE transactions (
    id SERIAL PRIMARY KEY,
    order_batch_code VARCHAR(64) NOT NULL,
    subscription_id INTEGER UNIQUE NOT NULL REFERENCES subscriptions(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    track_id INTEGER NOT NULL REFERENCES tracks(id) ON DELETE RESTRICT,
    artist_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    amount NUMERIC(12, 2) NOT NULL CHECK (amount >= 0),
    artist_revenue NUMERIC(12, 2) NOT NULL CHECK (artist_revenue >= 0),
    platform_fee NUMERIC(12, 2) NOT NULL CHECK (platform_fee >= 0),
    payment_method VARCHAR(50) NOT NULL DEFAULT 'MOCK_PAYMENT',
    status VARCHAR(20) NOT NULL DEFAULT 'SUCCESS' CHECK (status IN ('PENDING', 'SUCCESS', 'FAILED')),
    billing_month VARCHAR(7) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_revenue_split CHECK (artist_revenue + platform_fee = amount)
);

CREATE INDEX idx_transactions_artist_month ON transactions(artist_id, billing_month);
CREATE INDEX idx_transactions_track_month ON transactions(track_id, billing_month);
CREATE INDEX idx_transactions_batch ON transactions(order_batch_code);

-- ============================================================================
-- 11. BẢNG CERTIFICATES (In 1 Bill / 1 Giấy chứng nhận PDF gộp cho cả đơn 1..12 tháng)
-- ============================================================================
CREATE TABLE certificates (
    id SERIAL PRIMARY KEY,
    certificate_code VARCHAR(50) UNIQUE NOT NULL,
    order_batch_code VARCHAR(64) UNIQUE NOT NULL,
    subscription_id INTEGER NOT NULL REFERENCES subscriptions(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    track_id INTEGER NOT NULL REFERENCES tracks(id) ON DELETE RESTRICT,
    business_name VARCHAR(255) NOT NULL,
    package_name VARCHAR(255) NOT NULL,
    total_months INTEGER NOT NULL DEFAULT 1 CHECK (total_months >= 1),
    total_amount NUMERIC(12, 2) NOT NULL CHECK (total_amount >= 0),
    valid_from TIMESTAMP WITH TIME ZONE NOT NULL,
    valid_until TIMESTAMP WITH TIME ZONE NOT NULL,
    pdf_file_path VARCHAR(500) NOT NULL,
    issued_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_certificates_user_id ON certificates(user_id);

-- ============================================================================
-- 12. BẢNG PLAY_HISTORIES (Lịch sử lượt nghe hợp lệ > 30s từ API /track-play)
-- ============================================================================
CREATE TABLE play_histories (
    id SERIAL PRIMARY KEY,
    track_id INTEGER NOT NULL REFERENCES tracks(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    subscription_id INTEGER REFERENCES subscriptions(id) ON DELETE SET NULL,
    listened_seconds INTEGER NOT NULL DEFAULT 30 CHECK (listened_seconds >= 30),
    played_month VARCHAR(7) NOT NULL,
    played_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_play_histories_track_month ON play_histories(track_id, played_month);
CREATE INDEX idx_play_histories_anti_spam ON play_histories(user_id, track_id, played_at);

-- ============================================================================
-- 13. HÀM TỰ ĐỘNG KÍCH HOẠT GÓI THÁNG KẾ TIẾP & HẾT HẠN GÓI CŨ (CHU KỲ 12 THÁNG)
-- ============================================================================
CREATE OR REPLACE FUNCTION fn_sync_subscription_lifecycle()
RETURNS VOID AS $$
BEGIN
    UPDATE subscriptions
    SET status = 'EXPIRED', updated_at = CURRENT_TIMESTAMP
    WHERE status = 'ACTIVE' AND end_date < CURRENT_TIMESTAMP;

    UPDATE subscriptions
    SET status = 'ACTIVE', updated_at = CURRENT_TIMESTAMP
    WHERE status = 'PENDING'
      AND auto_activate = TRUE
      AND start_date <= CURRENT_TIMESTAMP
      AND end_date >= CURRENT_TIMESTAMP;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- 14. VIEW THỐNG KÊ DOANH THU (70-30) THEO TỪNG THÁNG CHO TỪNG TRACK
-- ============================================================================
CREATE VIEW v_monthly_track_revenues AS
SELECT 
    tr.id AS track_id,
    tr.title AS track_title,
    tr.artist_id,
    tr.artist_name,
    t.billing_month,
    COUNT(DISTINCT t.id) AS total_monthly_cycles_sold,
    COALESCE(SUM(t.amount), 0) AS gross_revenue,
    COALESCE(SUM(t.artist_revenue), 0) AS artist_share_70,
    COALESCE(SUM(t.platform_fee), 0) AS platform_share_30
FROM tracks tr
LEFT JOIN transactions t ON tr.id = t.track_id AND t.status = 'SUCCESS'
GROUP BY tr.id, tr.title, tr.artist_id, tr.artist_name, t.billing_month;