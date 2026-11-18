const SubscriptionModel = require("../../models/subscription.model");
const { verificationUrlFor } = require("../certificates/certificate-verify");

const sendError = (res, status, message) => {
    return res.status(status).json({
        success: false,
        error: message,
        message,
    });
};

exports.getMyLicenses = async (req, res) => {
    try {
        const licenses = await SubscriptionModel.findLicensesByUserId(req.user.id);

        // The PDF is served (and rendered on first request) by the authenticated
        // certificates API, not by the static path stored in the database.
        const data = licenses.map((license) => ({
            ...license,
            pdf_file_path: `/api/certificates/download/${license.certificate_code}`,
            verify_url: verificationUrlFor(license.certificate_code),
        }));

        return res.status(200).json({
            success: true,
            data,
        });
    } catch (error) {
        console.error("[My Licenses Error]:", error);
        return sendError(res, 500, "Lỗi máy chủ khi lấy danh sách bản quyền");
    }
};
