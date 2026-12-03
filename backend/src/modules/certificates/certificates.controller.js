const CertificateModel = require("../../models/certificate.model");
const { normalizeRole } = require("../../middlewares/auth.middleware");
const {
    isValidCertificateCode,
    isValidOrderBatchCode,
    ensureCertificatePdf,
    removeCertificatePdf,
} = require("./certificate-pdf");
const { isValidSignature, verificationUrlFor } = require("./certificate-verify");

const NOT_FOUND = "Certificate not found";
const NOT_VERIFIED = "Certificate is invalid or does not exist";
const LIST_STATUSES = new Set(["ACTIVE", "PENDING", "EXPIRED", "REVOKED"]);
const REASON_MIN = 5;
const REASON_MAX = 500;

const sendError = (res, status, message) => {
    return res.status(status).json({
        success: false,
        error: message,
        message,
    });
};

const downloadUrlFor = (certificateCode) => `/api/certificates/download/${certificateCode}`;

// Owners see their own certificates; ADMIN sees all. Anyone else gets the same
// 404 as a missing code, so certificate codes cannot be probed.
const canAccess = (user, certificate) =>
    normalizeRole(user.role) === "ADMIN" || Number(certificate.user_id) === Number(user.id);

exports.downloadUrlFor = downloadUrlFor;

exports.generate = async (req, res) => {
    const { orderBatchCode } = req.params;
    if (!isValidOrderBatchCode(orderBatchCode)) {
        return sendError(res, 400, "Invalid order code");
    }

    try {
        const certificate = await CertificateModel.findByOrderBatchCode(orderBatchCode);
        if (!certificate || !canAccess(req.user, certificate)) {
            return sendError(res, 404, NOT_FOUND);
        }

        // POST always re-renders, so the PDF picks up current business details.
        await ensureCertificatePdf(certificate, { force: true });

        return res.status(200).json({
            success: true,
            message: "Certificate generated successfully",
            data: {
                certificate_code: certificate.certificate_code,
                order_batch_code: certificate.order_batch_code,
                business_name: certificate.business_name,
                package_name: certificate.package_name,
                valid_from: certificate.valid_from,
                valid_until: certificate.valid_until,
                download_url: downloadUrlFor(certificate.certificate_code),
                verify_url: verificationUrlFor(certificate.certificate_code),
            },
        });
    } catch (error) {
        console.error("[Certificate Generate Error]:", error);
        return sendError(res, 500, "Server error while generating the certificate");
    }
};

exports.download = async (req, res) => {
    const { certificateCode } = req.params;
    if (!isValidCertificateCode(certificateCode)) {
        return sendError(res, 400, "Invalid certificate code");
    }

    try {
        const certificate = await CertificateModel.findByCertificateCode(certificateCode);
        if (!certificate || !canAccess(req.user, certificate)) {
            return sendError(res, 404, NOT_FOUND);
        }

        // Older orders have no file yet; render it on first download.
        const filePath = await ensureCertificatePdf(certificate);

        res.set("Cache-Control", "private, no-store");
        res.attachment(`${certificate.certificate_code}.pdf`);
        return res.sendFile(filePath, (error) => {
            if (!error) return;
            console.error("[Certificate Download Error]:", error);
            if (!res.headersSent) sendError(res, 500, "Could not send the certificate file");
        });
    } catch (error) {
        console.error("[Certificate Download Error]:", error);
        return sendError(res, 500, "Server error while downloading the certificate");
    }
};

// Public (no login): reached from the QR code on the PDF. A wrong signature,
// a malformed code and a missing certificate all get the same 404.
exports.verify = async (req, res) => {
    const { certificateCode } = req.params;
    const { sig } = req.query;
    res.set("Cache-Control", "no-store");
    if (!isValidCertificateCode(certificateCode) || !isValidSignature(certificateCode, sig)) {
        return sendError(res, 404, NOT_VERIFIED);
    }

    try {
        const certificate = await CertificateModel.findForVerification(certificateCode);
        if (!certificate) return sendError(res, 404, NOT_VERIFIED);

        return res.status(200).json({
            success: true,
            message: "Certificate is valid",
            data: {
                valid: true,
                is_active: certificate.current_status === "ACTIVE",
                area_m2: certificate.area_m2,
                business_address:certificate.business_address,
                locations:certificate.locations,
                scope_text:require('./certificate-scope').SCOPE_TEXT,
                catalog_url:require('./certificate-scope').catalogUrl(),
                track_count: certificate.track_count,
                certificate_code: certificate.certificate_code,
                business_name: certificate.business_name,
                track_title: certificate.track_title,
                artist_name: certificate.artist_name,
                package_name: certificate.package_name,
                total_months: certificate.total_months,
                valid_from: certificate.valid_from,
                valid_until: certificate.valid_until,
                issued_at: certificate.issued_at,
                revoked_at: certificate.revoked_at || null,
                status: certificate.current_status,
                checked_at: new Date().toISOString(),
            },
        });
    } catch (error) {
        console.error("[Certificate Verify Error]:", error);
        return sendError(res, 500, "Server error while verifying the certificate");
    }
};

// ADMIN: every certificate with its current status. ?search= matches codes,
// business name, email or track title; ?status= filters on the status.
exports.list = async (req, res) => {
    const search = typeof req.query.search === "string" ? req.query.search.trim().slice(0, 100) : "";
    const status = typeof req.query.status === "string" ? req.query.status.trim().toUpperCase() : "";
    if (status && !LIST_STATUSES.has(status)) {
        return sendError(res, 400, "Invalid status filter");
    }

    try {
        const certificates = await CertificateModel.findAllForAdmin({
            search: search || null,
            status: status || null,
        });
        return res.status(200).json({ success: true, data: certificates });
    } catch (error) {
        console.error("[Certificate List Error]:", error);
        return sendError(res, 500, "Server error while listing certificates");
    }
};

// ADMIN: permanently revokes a certificate and ends its licence (see
// CertificateModel.revoke). The cached PDF is dropped so the next download
// carries the "ĐÃ THU HỒI" stamp.
exports.revoke = async (req, res) => {
    const { certificateCode } = req.params;
    if (!isValidCertificateCode(certificateCode)) {
        return sendError(res, 400, "Invalid certificate code");
    }
    const reason = typeof req.body?.reason === "string" ? req.body.reason.trim() : "";
    if (reason.length < REASON_MIN || reason.length > REASON_MAX) {
        return sendError(res, 400, `Revocation reason must be ${REASON_MIN} to ${REASON_MAX} characters`);
    }

    try {
        const result = await CertificateModel.revoke(certificateCode, { revokedBy: req.user.id, reason });
        if (result.outcome === "not_found") return sendError(res, 404, NOT_FOUND);
        if (result.outcome === "already_revoked") {
            return sendError(res, 409, "This certificate has already been revoked");
        }

        try {
            await removeCertificatePdf(certificateCode);
        } catch (cleanupError) {
            console.error("[Certificate Revoke Cleanup Error]:", cleanupError);
        }

        return res.status(200).json({
            success: true,
            message: "Certificate revoked",
            data: {
                certificate_code: result.certificate.certificate_code,
                order_batch_code: result.certificate.order_batch_code,
                status: "REVOKED",
                revoked_at: result.certificate.revoked_at,
                revoked_reason: result.certificate.revoked_reason,
                ended_subscriptions: result.endedSubscriptions,
            },
        });
    } catch (error) {
        console.error("[Certificate Revoke Error]:", error);
        return sendError(res, 500, "Server error while revoking the certificate");
    }
};
