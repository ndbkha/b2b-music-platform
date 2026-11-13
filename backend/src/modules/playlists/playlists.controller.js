const PlaylistModel = require("../../models/playlist.model");

const printError = (error) => {
    console.log("[Tracks Error]", error)
};

const sendSuccess = (res, data) => {
    return res.status(200).json({
        success: true,
        data: data
    })
}

const sendError = (res, status, message) => {
    return res.status(status).json({
        success: false,
        error: message,
        message,
    });
};

const validateRequirement = (res, requiredFields) => {
    for (const [key, value] of Object.entries(requiredFields)) {
        if (!value) {
            return sendError(res, 400, `Thiếu ${key}`);
        }
    }

    return null;
}

exports.findByUserId = async (req, res) => {
    try {
        const { userId } = req.params;
        if (!userId) {
            return sendError(res, 400, "Thiếu userId");
        }

    } catch (error) {
        printError(error);
        return sendError(res, 500, "Gặp lỗi khi tìm kiếm playlist")
    }
};