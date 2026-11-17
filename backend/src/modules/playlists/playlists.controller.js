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

exports.findByUserId = async (req, res) => {
    try {
        const userId = req.user.id;
        return sendSuccess(res, await PlaylistModel.findByUserId(userId));
    } catch (error) {
        printError(error);
        return sendError(res, 500, "Gặp lỗi khi tìm kiếm playlist")
    }
};

exports.findByIdWithTracks = async (req, res) => {
    try {
        const userId = req.user.id;
        const { playlistId } = req.params;

        if (!playlistId) {
            return sendError(res, 400, "Thiếu playlistId");
        }

        return sendSuccess(res, await PlaylistModel.findByIdWithTracks(playlistId, userId));
    } catch (error) {
        printError(error);
        return sendError(res, 500, "Gặp lỗi tìm playlist qua ID")
    }
};

exports.create = async (req, res) => {
    try {
        const userId = req.user.id;
        const { name } = req.body;

        if (!name) {
            return sendError(res, 400, "Yêu cầu tên của playlist");
        }

        return sendSuccess(res, await PlaylistModel.create(userId, req.body));
    } catch (error) {
        printError(error);
        return sendError(res, 500, "Gặp lỗi tìm playlist qua ID")
    }
};

exports.deleteById = async (req, res) => {
    try {
        const userId = req.user.id;
        const { playlistId } = req.params;
        return sendSuccess(res, await PlaylistModel.deleteById(playlistId, userId));
    } catch (error) {
        printError(error);
        return sendError(res, 500, "Gặp lỗi tìm playlist qua ID")
    }
};

exports.addTrack = async (req, res) => {
    try {
        const userId = req.user.id;
        const { playlistId } = req.params;
        const { track_id, position } = req.body;
 
        if (!playlistId) {
            return sendError(res, 400, "Thiếu ID của playlist");
        }

        if (!track_id) {
            return sendError(res, 400, "Yêu cầu ID của bản nhạc để thêm vào playlist");
        }

        if (position) {
            try {
                const num = Number(position);

                if (num < 0) {
                    return sendError(res, 400, "position không được âm");
                }
            } catch (error) {
                return sendSuccess(res, 400, "position không phải là số hợp lệ");
            }
        }

        return sendSuccess(res, await PlaylistModel.addTrack(playlistId, userId, { trackId: track_id, position }));
    } catch (error) {
        printError(error);
        return sendError(res, 500, "Gặp lỗi tìm playlist qua ID")
    }
};

exports.removeTrack = async (req, res) => {
    try {
        const userId = req.user.id;
        const { playlistId, trackId } = req.params;
        return sendSuccess(res, await PlaylistModel.removeTrack(playlistId, userId, trackId));
    } catch (error) {
        printError(error);
        return sendError(res, 500, "Gặp lỗi tìm playlist qua ID")
    }
};


