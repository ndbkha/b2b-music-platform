-- ============================================================================
-- FILE: ./backend/src/config/seed.sql
-- MỤC ĐÍCH: Dữ liệu thủ công
-- MẬT KHẨU CHUNG CHO TẤT CẢ TÀI KHOẢN: password123
-- ============================================================================

BEGIN;

TRUNCATE TABLE 
    play_histories,
    certificates,
    transactions,
    subscriptions,
    cart_items,
    playlist_tracks,
    playlists,
    tracks,
    pricing_tiers,
    password_reset_tokens,
    refresh_tokens,
    users
RESTART IDENTITY CASCADE;

-- 1. SEED BẢNG USERS
INSERT INTO users (email, password_hash, full_name, role, is_active, business_name, tax_code, business_address, artist_name, bank_name, bank_account_number)
VALUES
    ('admin@musicb2b.vn', crypt('password123', gen_salt('bf', 10)), 'Quản Trị Viên Hệ Thống', 'ADMIN', TRUE, NULL, NULL, NULL, NULL, NULL, NULL),
    ('artist1@musicb2b.vn', crypt('password123', gen_salt('bf', 10)), 'Nguyễn Hoàng Dũng', 'ARTIST', TRUE, NULL, NULL, NULL, 'Hoàng Dũng Indie', 'Vietcombank', '0071001234567'),
    ('artist2@musicb2b.vn', crypt('password123', gen_salt('bf', 10)), 'Trần Minh Tâm', 'ARTIST', TRUE, NULL, NULL, NULL, 'Tâm Lofi Chill', 'Techcombank', '1903456789012'),
    ('phela@business.vn', crypt('password123', gen_salt('bf', 10)), 'Lê Văn Quản Lý', 'BUSINESS', TRUE, 'Phê La Coffee & Tea - Chi nhánh Quận 1', '0316543210', '125 Nguyễn Huệ, Quận 1, TP.HCM', NULL, NULL, NULL),
    ('pizza4ps@business.vn', crypt('password123', gen_salt('bf', 10)), 'Trần Thị Đại Diện', 'BUSINESS', TRUE, 'Pizza 4Ps - Lê Thánh Tôn', '0311223344', '8/15 Lê Thánh Tôn, Quận 1, TP.HCM', NULL, NULL, NULL),
    ('katinat@business.vn', crypt('password123', gen_salt('bf', 10)), 'Phạm Quốc Bảo', 'BUSINESS', FALSE, 'Katinat Saigon Kafe - Đồng Khởi', '0319988776', '91 Đồng Khởi, Quận 1, TP.HCM', NULL, NULL, NULL);

-- 2. SEED BẢNG PRICING_TIERS
INSERT INTO pricing_tiers (tier_code, tier_name, base_price, description)
VALUES
    ('BASIC', 'Hạng Cơ Bản (Indie / Acoustic)', 100000.00, 'Phù hợp cho nhạc nền nhẹ nhàng, nghệ sĩ mới'),
    ('STANDARD', 'Hạng Phổ Thông (Standard)', 200000.00, 'Nhạc quán cafe, nhà hàng phổ biến'),
    ('TRENDING', 'Hạng Thịnh Hành (Trending)', 350000.00, 'Bản nhạc có lượt phát cao trên nền tảng'),
    ('HIT', 'Hạng Độc Quyền / Hit (Premium)', 500000.00, 'Ca khúc nổi tiếng, thu hút khách hàng thương mại');

-- 3. SEED BẢNG TRACKS
INSERT INTO tracks (
    artist_id, tier_id, title, artist_name, genre,
    duration_seconds, preview_start_seconds, preview_duration_seconds,
    base_monthly_price, discount_percent, current_monthly_price,
    thumbnail_url, thumbnail_public_id, audio_r2_key, file_path,
    status, rejection_reason, total_plays
)
VALUES
    (
        2, 2, 'Nắng Sớm Sài Gòn (Acoustic)', 'Hoàng Dũng Indie', 'Acoustic',
        215, 45, 15, 200000.00, 0.00, 200000.00,
        'https://res.cloudinary.com/demo/image/upload/v1700000001/music-b2b/thumbnails/nang-som-sai-gon.jpg',
        'music-b2b/thumbnails/nang-som-sai-gon',
        'audio/2026/11/sample-nang-som.mp3',
        'r2://music-b2b-bucket/audio/2026/11/sample-nang-som.mp3',
        'APPROVED', NULL, 125
    ),
    (
        2, 3, 'Chiều Thu Hà Nội', 'Hoàng Dũng Indie', 'Ballad / Chill',
        240, 60, 15, 350000.00, 10.00, 315000.00,
        'https://res.cloudinary.com/demo/image/upload/v1700000002/music-b2b/thumbnails/chieu-thu-ha-noi.jpg',
        'music-b2b/thumbnails/chieu-thu-ha-noi',
        'audio/2026/11/sample-chieu-thu.mp3',
        'r2://music-b2b-bucket/audio/2026/11/sample-chieu-thu.mp3',
        'APPROVED', NULL, 340
    ),
    (
        3, 1, 'Mưa Trên Phố Cổ (Lofi Mix)', 'Tâm Lofi Chill', 'Lofi',
        180, 30, 12, 100000.00, 0.00, 100000.00,
        'https://res.cloudinary.com/demo/image/upload/v1700000003/music-b2b/thumbnails/mua-pho-co.jpg',
        'music-b2b/thumbnails/mua-pho-co',
        'audio/2026/11/sample-mua-pho-co.mp3',
        'r2://music-b2b-bucket/audio/2026/11/sample-mua-pho-co.mp3',
        'APPROVED', NULL, 90
    ),
    (
        2, 4, 'Bản Giao Hưởng Mùa Đông', 'Hoàng Dũng Indie', 'Instrumental',
        260, 50, 15, 500000.00, 20.00, 400000.00,
        'https://res.cloudinary.com/demo/image/upload/v1700000004/music-b2b/thumbnails/giao-huong-mua-dong.jpg',
        'music-b2b/thumbnails/giao-huong-mua-dong',
        'audio/2026/11/sample-mua-dong.mp3',
        'r2://music-b2b-bucket/audio/2026/11/sample-mua-dong.mp3',
        'APPROVED', NULL, 510
    ),
    (
        3, 2, 'Đêm Trắng Cafe', 'Tâm Lofi Chill', 'Jazz / Lofi',
        195, 40, 15, 200000.00, 0.00, 200000.00,
        'https://res.cloudinary.com/demo/image/upload/v1700000005/music-b2b/thumbnails/dem-trang-cafe.jpg',
        'music-b2b/thumbnails/dem-trang-cafe',
        'audio/2026/11/sample-dem-trang.mp3',
        'r2://music-b2b-bucket/audio/2026/11/sample-dem-trang.mp3',
        'PENDING', NULL, 0
    ),
    (
        3, 1, 'Bản Thu Nháp (Demo)', 'Tâm Lofi Chill', 'Acoustic',
        120, 20, 10, 100000.00, 0.00, 100000.00,
        'https://res.cloudinary.com/demo/image/upload/v1700000006/music-b2b/thumbnails/ban-thu-nhap.jpg',
        'music-b2b/thumbnails/ban-thu-nhap',
        'audio/2026/11/sample-demo.mp3',
        'r2://music-b2b-bucket/audio/2026/11/sample-demo.mp3',
        'REJECTED', 'Chất lượng âm thanh bị rè ở giây thứ 40 và chưa đủ chuẩn bitrate 320kbps.', 0
    );

-- 4. SEED BẢNG PLAYLISTS & PLAYLIST_TRACKS
INSERT INTO playlists (user_id, name, description)
VALUES
    (4, 'Nhạc Sáng Acoustic Phê La', 'Danh sách nhạc nhẹ nhàng khung giờ 07:00 - 11:00 sáng'),
    (4, 'Lofi Chiều Mưa Quận 1', 'Nhạc nền thư giãn cho khách ngồi làm việc buổi chiều'),
    (5, 'Pizza 4Ps Dinner Ambience', 'Nhạc hòa tấu lãng mạn khung giờ tối');

INSERT INTO playlist_tracks (playlist_id, track_id, position)
VALUES
    (1, 1, 1),
    (1, 3, 2),
    (2, 3, 1),
    (3, 2, 1),
    (3, 4, 2);

-- 5. SEED BẢNG CART_ITEMS
INSERT INTO cart_items (user_id, track_id, months)
VALUES
    (4, 2, 3),
    (4, 4, 12),
    (5, 1, 6);

-- 6. KỊCH BẢN 1: Pizza 4Ps (User 5) mua 1 tháng Track 2
INSERT INTO subscriptions (order_batch_code, user_id, track_id, package_name, month_cycle, total_months, locked_price, status, auto_activate, start_date, end_date)
VALUES
    ('ORD-202610-0001', 5, 2, 'Gói Bản Quyền 01 Tháng - Bản nhạc: Chiều Thu Hà Nội', 1, 1, 315000.00, 'EXPIRED', FALSE, CURRENT_TIMESTAMP - INTERVAL '35 days', CURRENT_TIMESTAMP - INTERVAL '5 days');

INSERT INTO transactions (order_batch_code, subscription_id, user_id, track_id, artist_id, amount, artist_revenue, platform_fee, payment_method, status, billing_month)
VALUES
    ('ORD-202610-0001', 1, 5, 2, 2, 315000.00, 220500.00, 94500.00, 'MOCK_PAYMENT', 'SUCCESS', TO_CHAR(CURRENT_TIMESTAMP - INTERVAL '1 month', 'YYYY-MM'));

INSERT INTO certificates (certificate_code, order_batch_code, subscription_id, user_id, track_id, business_name, package_name, total_months, total_amount, valid_from, valid_until, pdf_file_path)
VALUES
    ('CERT-202610-0001', 'ORD-202610-0001', 1, 5, 2, 'Pizza 4Ps - Lê Thánh Tôn', 'Gói Bản Quyền 01 Tháng - Bản nhạc: Chiều Thu Hà Nội', 1, 315000.00, CURRENT_TIMESTAMP - INTERVAL '35 days', CURRENT_TIMESTAMP - INTERVAL '5 days', '/downloads/certificates/CERT-202610-0001.pdf');

-- 7. KỊCH BẢN 2: Phê La (User 4) mua 1 tháng Track 3 (100.000đ)
INSERT INTO subscriptions (order_batch_code, user_id, track_id, package_name, month_cycle, total_months, locked_price, status, auto_activate, start_date, end_date)
VALUES
    ('ORD-202611-0001', 4, 3, 'Gói Bản Quyền 01 Tháng - Bản nhạc: Mưa Trên Phố Cổ (Lofi Mix)', 1, 1, 100000.00, 'ACTIVE', TRUE, CURRENT_TIMESTAMP - INTERVAL '5 days', CURRENT_TIMESTAMP + INTERVAL '25 days');

INSERT INTO transactions (order_batch_code, subscription_id, user_id, track_id, artist_id, amount, artist_revenue, platform_fee, payment_method, status, billing_month)
VALUES
    ('ORD-202611-0001', 2, 4, 3, 3, 100000.00, 70000.00, 30000.00, 'MOCK_PAYMENT', 'SUCCESS', TO_CHAR(CURRENT_TIMESTAMP, 'YYYY-MM'));

INSERT INTO certificates (certificate_code, order_batch_code, subscription_id, user_id, track_id, business_name, package_name, total_months, total_amount, valid_from, valid_until, pdf_file_path)
VALUES
    ('CERT-202611-0001', 'ORD-202611-0001', 2, 4, 3, 'Phê La Coffee & Tea - Chi nhánh Quận 1', 'Gói Bản Quyền 01 Tháng - Bản nhạc: Mưa Trên Phố Cổ (Lofi Mix)', 1, 100000.00, CURRENT_TIMESTAMP - INTERVAL '5 days', CURRENT_TIMESTAMP + INTERVAL '25 days', '/downloads/certificates/CERT-202611-0001.pdf');

-- 8. KỊCH BẢN 3: Phê La (User 4) mua 12 tháng Track 1 (Khóa giá 200.000đ/tháng)
DO $$
DECLARE
    m INT;
    sub_id INT;
    first_sub_id INT;
    v_start TIMESTAMP WITH TIME ZONE;
    v_end TIMESTAMP WITH TIME ZONE;
    v_month VARCHAR(7);
BEGIN
    FOR m IN 1..12 LOOP
        v_start := CURRENT_TIMESTAMP + ((m - 1) * INTERVAL '30 days');
        v_end   := CURRENT_TIMESTAMP + (m * INTERVAL '30 days');
        v_month := TO_CHAR(v_start, 'YYYY-MM');

        INSERT INTO subscriptions (
            order_batch_code, user_id, track_id, package_name,
            month_cycle, total_months, locked_price, status, auto_activate, start_date, end_date
        ) VALUES (
            'ORD-202611-0012', 4, 1,
            'Gói Bản Quyền 12 Tháng (Kỳ ' || m || '/12) - Bản nhạc: Nắng Sớm Sài Gòn (Acoustic)',
            m, 12, 200000.00,
            CASE WHEN m = 1 THEN 'ACTIVE' ELSE 'PENDING' END,
            TRUE, v_start, v_end
        ) RETURNING id INTO sub_id;

        IF m = 1 THEN
            first_sub_id := sub_id;
        END IF;

        INSERT INTO transactions (
            order_batch_code, subscription_id, user_id, track_id, artist_id,
            amount, artist_revenue, platform_fee, payment_method, status, billing_month
        ) VALUES (
            'ORD-202611-0012', sub_id, 4, 1, 2,
            200000.00, 140000.00, 60000.00, 'MOCK_PAYMENT', 'SUCCESS', v_month
        );
    END LOOP;

    INSERT INTO certificates (
        certificate_code, order_batch_code, subscription_id, user_id, track_id,
        business_name, package_name, total_months, total_amount, valid_from, valid_until, pdf_file_path
    ) VALUES (
        'CERT-202611-0012', 'ORD-202611-0012', first_sub_id, 4, 1,
        'Phê La Coffee & Tea - Chi nhánh Quận 1',
        'Gói Bản Quyền 12 Tháng - Bản nhạc: Nắng Sớm Sài Gòn (Acoustic)',
        12, 2400000.00,
        CURRENT_TIMESTAMP, CURRENT_TIMESTAMP + INTERVAL '360 days',
        '/downloads/certificates/CERT-202611-0012.pdf'
    );
END $$;

-- 9. KỊCH BẢN 4: Pizza 4Ps (User 5) đặt mua Track 4
INSERT INTO subscriptions (order_batch_code, user_id, track_id, package_name, month_cycle, total_months, locked_price, status, auto_activate, start_date, end_date)
VALUES
    ('ORD-202611-0099', 5, 4, 'Gói Bản Quyền 01 Tháng - Bản nhạc: Bản Giao Hưởng Mùa Đông', 1, 1, 400000.00, 'PENDING', FALSE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP + INTERVAL '30 days');

INSERT INTO transactions (order_batch_code, subscription_id, user_id, track_id, artist_id, amount, artist_revenue, platform_fee, payment_method, status, billing_month)
VALUES
    ('ORD-202611-0099', 15, 5, 4, 2, 400000.00, 280000.00, 120000.00, 'MANUAL_ADMIN', 'PENDING', TO_CHAR(CURRENT_TIMESTAMP, 'YYYY-MM'));

-- 10. SEED BẢNG PLAY_HISTORIES
INSERT INTO play_histories (track_id, user_id, subscription_id, listened_seconds, played_month, played_at)
VALUES
    (2, 5, 1, 240, TO_CHAR(CURRENT_TIMESTAMP - INTERVAL '1 month', 'YYYY-MM'), CURRENT_TIMESTAMP - INTERVAL '20 days'),
    (2, 5, 1, 195, TO_CHAR(CURRENT_TIMESTAMP - INTERVAL '1 month', 'YYYY-MM'), CURRENT_TIMESTAMP - INTERVAL '18 days'),
    (3, 4, 2, 180, TO_CHAR(CURRENT_TIMESTAMP, 'YYYY-MM'), CURRENT_TIMESTAMP - INTERVAL '3 days'),
    (3, 4, 2, 150, TO_CHAR(CURRENT_TIMESTAMP, 'YYYY-MM'), CURRENT_TIMESTAMP - INTERVAL '2 days'),
    (1, 4, 3, 215, TO_CHAR(CURRENT_TIMESTAMP, 'YYYY-MM'), CURRENT_TIMESTAMP - INTERVAL '2 days'),
    (1, 4, 3, 200, TO_CHAR(CURRENT_TIMESTAMP, 'YYYY-MM'), CURRENT_TIMESTAMP - INTERVAL '1 day'),
    (1, 4, 3, 210, TO_CHAR(CURRENT_TIMESTAMP, 'YYYY-MM'), CURRENT_TIMESTAMP);

COMMIT;