const db = require("../config/db");

// Status of the licence behind certificate `c`: REVOKED wins; otherwise ACTIVE
// if any cycle of the order is active, else the first cycle's status.
const CURRENT_STATUS_SQL = `CASE WHEN c.revoked_at IS NOT NULL THEN 'REVOKED' ELSE COALESCE(
            (SELECT CASE WHEN o.status='ACTIVE' AND o.end_date<=NOW() THEN 'EXPIRED' WHEN o.status='ACTIVE' AND o.start_date>NOW() THEN 'PENDING' ELSE o.status END FROM license_orders o WHERE o.id=c.license_order_id),
            (SELECT s.status FROM subscriptions s
             WHERE s.order_batch_code = c.order_batch_code AND s.status = 'ACTIVE' LIMIT 1),
            (SELECT s.status FROM subscriptions s
             WHERE s.order_batch_code = c.order_batch_code ORDER BY s.month_cycle ASC LIMIT 1)
          ) END`;

const CertificateModel = {
    async findByOrderBatchCode(orderBatchCode) {
        const result = await db.query(
            `SELECT 
          c.*,
          (SELECT tx.payment_method FROM transactions tx WHERE tx.license_order_id=c.license_order_id) AS payment_method,
          u.email AS business_email,
          COALESCE((SELECT o.tax_code FROM license_orders o WHERE o.id=c.license_order_id),u.tax_code) AS tax_code,
          COALESCE((SELECT o.business_address FROM license_orders o WHERE o.id=c.license_order_id),u.business_address) AS business_address,
          (SELECT o.area_m2 FROM license_orders o WHERE o.id=c.license_order_id) AS area_m2,
          (SELECT o.locations FROM license_orders o WHERE o.id=c.license_order_id) AS locations,
          (SELECT json_agg(json_build_object('title',t.title,'artist_name',t.artist_name) ORDER BY t.track_id) FROM license_order_tracks t WHERE t.license_order_id=c.license_order_id) AS tracks,
          tr.title AS track_title,
          tr.artist_name,
          tr.genre,
          tr.duration_seconds
       FROM certificates c
       JOIN users u ON c.user_id = u.id
       LEFT JOIN tracks tr ON c.track_id = tr.id
       WHERE c.order_batch_code = $1`,
            [orderBatchCode],
        );
        return result.rows[0] || null;
    },

    async findByCertificateCode(certificateCode) {
        const result = await db.query(
            `SELECT 
          c.*,
          (SELECT tx.payment_method FROM transactions tx WHERE tx.license_order_id=c.license_order_id) AS payment_method,
          u.email AS business_email,
          COALESCE((SELECT o.tax_code FROM license_orders o WHERE o.id=c.license_order_id),u.tax_code) AS tax_code,
          COALESCE((SELECT o.business_address FROM license_orders o WHERE o.id=c.license_order_id),u.business_address) AS business_address,
          (SELECT o.area_m2 FROM license_orders o WHERE o.id=c.license_order_id) AS area_m2,
          (SELECT o.locations FROM license_orders o WHERE o.id=c.license_order_id) AS locations,
          (SELECT json_agg(json_build_object('title',t.title,'artist_name',t.artist_name) ORDER BY t.track_id) FROM license_order_tracks t WHERE t.license_order_id=c.license_order_id) AS tracks,
          tr.title AS track_title,
          tr.artist_name
       FROM certificates c
       JOIN users u ON c.user_id = u.id
       LEFT JOIN tracks tr ON c.track_id = tr.id
       WHERE c.certificate_code = $1`,
            [certificateCode],
        );
        return result.rows[0] || null;
    },

    // Public verification view: only what a third party needs to check the
    // certificate, plus the subscription status as of now.
    async findForVerification(certificateCode) {
        await db.query("SELECT fn_sync_subscription_lifecycle()");
        const result = await db.query(
            `SELECT
          c.certificate_code,
          c.business_name,
          c.package_name,
          c.total_months,
          c.valid_from,
          c.valid_until,
          c.issued_at,
          c.revoked_at,
          COALESCE((SELECT o.business_address FROM license_orders o WHERE o.id=c.license_order_id),(SELECT u.business_address FROM users u WHERE u.id=c.user_id)) AS business_address,
          (SELECT o.locations FROM license_orders o WHERE o.id=c.license_order_id) AS locations,
          (SELECT o.area_m2 FROM license_orders o WHERE o.id=c.license_order_id) AS area_m2,
          (SELECT count(*) FROM license_order_tracks t WHERE t.license_order_id=c.license_order_id) AS track_count,
          tr.title AS track_title,
          tr.artist_name,
          ${CURRENT_STATUS_SQL} AS current_status
       FROM certificates c
       LEFT JOIN tracks tr ON c.track_id = tr.id
       WHERE c.certificate_code = $1`,
            [certificateCode],
        );
        const row = result.rows[0];
        return row ? { ...row, total_months: Number(row.total_months) } : null;
    },

    // ADMIN list, newest first. `search` matches codes, business, email or track
    // title; `status` filters on ACTIVE | PENDING | EXPIRED | REVOKED.
    async findAllForAdmin({ search = null, status = null, limit = 200 } = {}) {
        await db.query("SELECT fn_sync_subscription_lifecycle()");
        const pattern = search ? `%${search.replace(/[\\%_]/g, (ch) => `\\${ch}`)}%` : null;
        const result = await db.query(
            `SELECT * FROM (
          SELECT
            c.certificate_code,
            c.order_batch_code,
            c.business_name,
            c.package_name,
            c.total_months,
            c.total_amount,
            c.valid_from,
            c.valid_until,
            c.issued_at,
            c.revoked_at,
            c.revoked_reason,
            u.email AS business_email,
            rb.email AS revoked_by_email,
            tr.title AS track_title,
            tr.artist_name,
            ${CURRENT_STATUS_SQL} AS current_status
          FROM certificates c
          JOIN users u ON c.user_id = u.id
          LEFT JOIN tracks tr ON c.track_id = tr.id
          LEFT JOIN users rb ON c.revoked_by = rb.id
          WHERE $1::text IS NULL
             OR c.certificate_code ILIKE $1 OR c.order_batch_code ILIKE $1
             OR c.business_name ILIKE $1 OR u.email ILIKE $1 OR tr.title ILIKE $1
       ) listed
       WHERE $2::text IS NULL OR listed.current_status = $2
       ORDER BY listed.issued_at DESC, listed.certificate_code DESC
       LIMIT $3`,
            [pattern, status, limit],
        );
        return result.rows.map((row) => ({
            ...row,
            total_months: Number(row.total_months),
            total_amount: Number(row.total_amount),
        }));
    },

    // Permanently revokes a certificate and ends the licence it covers: every
    // ACTIVE or PENDING subscription cycle of the order becomes EXPIRED, so
    // streaming stops and the lifecycle job never re-activates them.
    async revoke(certificateCode, { revokedBy, reason }) {
        return db.withTransaction(async (client) => {
            const existing = await client.query(
                `SELECT certificate_code, order_batch_code, revoked_at
         FROM certificates WHERE certificate_code = $1 FOR UPDATE`,
                [certificateCode],
            );
            const current = existing.rows[0];
            if (!current) return { outcome: "not_found" };
            if (current.revoked_at) return { outcome: "already_revoked", certificate: current };

            const updated = await client.query(
                `UPDATE certificates
         SET revoked_at = CURRENT_TIMESTAMP, revoked_by = $2, revoked_reason = $3
         WHERE certificate_code = $1
         RETURNING certificate_code, order_batch_code, revoked_at, revoked_reason`,
                [certificateCode, revokedBy, reason],
            );
            await client.query("UPDATE license_orders SET status='REVOKED' WHERE order_code=$1", [current.order_batch_code]);
            const ended = await client.query(
                `UPDATE subscriptions
         SET status = 'EXPIRED', updated_at = CURRENT_TIMESTAMP
         WHERE order_batch_code = $1 AND status IN ('ACTIVE', 'PENDING')`,
                [current.order_batch_code],
            );
            return { outcome: "revoked", certificate: updated.rows[0], endedSubscriptions: ended.rowCount };
        });
    },

    async updatePdfFilePath(certificateCode, pdfFilePath) {
        const result = await db.query(
            `UPDATE certificates
       SET pdf_file_path = $1, issued_at = CURRENT_TIMESTAMP
       WHERE certificate_code = $2
       RETURNING *`,
            [pdfFilePath, certificateCode],
        );
        return result.rows[0] || null;
    },
};

module.exports = CertificateModel;
