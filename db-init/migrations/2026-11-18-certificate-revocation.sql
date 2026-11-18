-- Thêm cột thu hồi Giấy chứng nhận vào database ĐÃ CÓ dữ liệu (init.sql chỉ chạy khi tạo volume mới).
-- Chạy được nhiều lần (idempotent). Postgres không tự chạy file trong thư mục con migrations/ khi khởi tạo.
--
--   docker compose exec -T db psql -U admin -d music_b2b -v ON_ERROR_STOP=1 < db-init/migrations/2026-11-18-certificate-revocation.sql

ALTER TABLE certificates ADD COLUMN IF NOT EXISTS revoked_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE certificates ADD COLUMN IF NOT EXISTS revoked_by INTEGER REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE certificates ADD COLUMN IF NOT EXISTS revoked_reason TEXT;

ALTER TABLE certificates DROP CONSTRAINT IF EXISTS chk_certificates_revocation;
ALTER TABLE certificates ADD CONSTRAINT chk_certificates_revocation CHECK (
    (revoked_at IS NULL AND revoked_by IS NULL AND revoked_reason IS NULL)
    OR (revoked_at IS NOT NULL AND revoked_reason IS NOT NULL)
);
