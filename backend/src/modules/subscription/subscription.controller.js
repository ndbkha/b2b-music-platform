const SubscriptionModel = require("../../models/subscription.model");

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

        // PDF generation belongs to a later milestone; expose the column as null
        // until files actually exist instead of handing out dead links.
        const data = licenses.map((license) => ({ ...license, pdf_file_path: null }));

        return res.status(200).json({
            success: true,
            data,
        });
    } catch (error) {
        console.error("[My Licenses Error]:", error);
        return sendError(res, 500, "Lỗi máy chủ khi lấy danh sách bản quyền");
    }
};
