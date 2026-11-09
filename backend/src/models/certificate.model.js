const db = require("../config/db");

const CertificateModel = {
    async findByOrderBatchCode(orderBatchCode) {
        const result = await db.query(
            `SELECT 
          c.*,
          u.email AS business_email,
          u.tax_code,
          u.business_address,
          tr.title AS track_title,
          tr.artist_name,
          tr.genre,
          tr.duration_seconds
       FROM certificates c
       JOIN users u ON c.user_id = u.id
       JOIN tracks tr ON c.track_id = tr.id
       WHERE c.order_batch_code = $1`,
            [orderBatchCode],
        );
        return result.rows[0] || null;
    },

    async findByCertificateCode(certificateCode) {
        const result = await db.query(
            `SELECT 
          c.*,
          u.email AS business_email,
          u.tax_code,
          u.business_address,
          tr.title AS track_title,
          tr.artist_name
       FROM certificates c
       JOIN users u ON c.user_id = u.id
       JOIN tracks tr ON c.track_id = tr.id
       WHERE c.certificate_code = $1`,
            [certificateCode],
        );
        return result.rows[0] || null;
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
