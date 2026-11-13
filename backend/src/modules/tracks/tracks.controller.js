const TrackModel = require('../../models/track.model');
const PlayHistoryModel = require('../../models/play-history.model');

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

exports.recordPlay = async (req, res) => {
    try {
        const userId = req.user.id;
        const { track_id, listened_seconds } = req.body;

        if (!track_id) {
            return sendError(res, 400, "Yêu cầu ID của bản nhạc");
        }

        return sendSuccess(res, PlayHistoryModel.recordPlay({ userId, trackId: track_id, listenedSeconds: listened_seconds }));
    } catch (error) {
        printError(error);
        return sendError(res, 500, "Gặp lỗi khi ghi nhận lượt nghe");
    }
};

exports.findAllActivePricingTiers = async (req, res) => {
    try {
        const tiers = TrackModel.findAllActivePricingTiers();
        return sendSuccess(res, tiers);        
    } catch (error) {
        printError(error);
        return sendError(res, 500, "Gặp lỗi khi tìm các pricing tier");
    }
};

exports.updatePricingTierByAdmin = async (req, res) => {
    try {
        const { tierId } = req.params;
        
        if (!tierId) {
            return sendError(res, 400, "Thiếu tierId");
        }
        
        const { basePrice, description, isActive } = req.body;

        if (!basePrice && !description && !isActive) {
            return sendError(res, 400, `Input body không chứa thay đổi nào cho tier ${tierId}`);
        }
 
        const data = TrackModel.updatePricingTierByAdmin(tierId, {basePrice, description, isActive});

        return sendSuccess(res, data);
    } catch (error) {
        printError(error);
        return sendError(res, 500, "Gặp lỗi khi cập nhật pricing tier")
    }
};

exports.findAllApproved = async (req, res) => {
    try {
        return sendSuccess(res, TrackModel.findAllApproved(req.query));
    } catch (error) {
        printError(error);
        return sendError(res, 500, "Gặp lỗi khi tìm các bản nhạc được duyệt");
    }
}

exports.findById = async (req, res) => {
    try {
        const { trackId } = req.params;
        const { userId } = req.query;

        return sendSuccess(res, TrackModel.findById({trackId, userId}));
    } catch (error) {
        printError(error);
        return sendError(res, 500, "Gặp lỗi khi tìm nhạc qua ID");
    }
};

exports.create = async (req, res) => {
    try {
        const artistId = req.user.id;
        const { tierId, title, artistName, thumbnailUrl, audioR2Key, filePath } = req.body;

        const valRes = validateRequirement(res, {
            tierId,
            title,
            artistName,
            thumbnailUrl,
            audioR2Key,
            filePath
        });

        if (valRes) {
            return valRes;
        }

        return sendSuccess(res, TrackModel.create({ artistId, ...req.body }));
    } catch (error) {
        printError(error);
        return sendError(res, 500, "Gặp lỗi khi tạo nhạc");
    }
};

exports.findByArtistId = async (req, res) => {
    try {
        const artistId = req.user.id;
        return sendSuccess(res, TrackModel.findByArtistId(artistId));
    } catch (error) {
        printError(error);
        return sendError(res, 500, "Gặp lỗi khi tìm nhạc");
    }
};

exports.updateMetadataByArtist = async (res, req) => {
    try {
        const artistId = req.user.id;
        const { trackId } = req.params;
        const { 
            title,
            genre,
            thumbnail_url,
            thumbnail_public_id,
            preview_start_seconds,
            preview_duration_seconds,
        } = req.body;

        const valRes = validateRequirement({ 
            title,
            genre,
            thumbnail_url,
            thumbnail_public_id,
            preview_start_seconds,
            preview_duration_seconds,
        });
        if (valRes) {
            return valRes;
        }

        return sendSuccess(res, TrackModel.updateMetadataByArtist(trackId, artistId, {
            title, 
            genre, 
            previewStartSeconds: preview_start_seconds, 
            previewDurationSeconds: preview_duration_seconds, 
            thumbnailUrl: thumbnail_url, 
            thumbnailPublicId: thumbnail_public_id 
        }));
    } catch (error) {
        printError(error);
        return sendError(res, 500, "Gặp lỗi khi cập nhật metadata cho nhạc");
    }
};

exports.updatePricingByArtist = async (req, res) => {
    try {
        const artistId = req.user.id;
        const { trackId } = req.params;
        const { tier_id, discount_percent } = req.body;

        const valRes = validateRequirement(res, {tier_id, discount_percent});
        if (valRes) {
            return valRes;
        }

        return sendSuccess(res, TrackModel.updatePricingByArtist(trackId, artistId, {tierId: tier_id, discountPercent: discount_percent}));

    } catch (error) {
        printError(error);
        return sendError(res, 500, "Gặp lỗi khi cập nhật pricing cho nhạc");
    }
};

exports.findAllForAdmin = async (req, res) => {
    try {
        return sendSuccess(res, TrackModel.findAllForAdmin(req.query));
    } catch (error) {
        printError(error);
        return sendError(res, 500, "Gặp lỗi khi tìm kiếm");
    }
};

exports.reviewTrackByAdmin = async (req, res) => {
    try {
        const { trackId, status, rejection_reason } = req.body;

        const valRes = validateRequirement(res, {trackId, status});
        if (valRes) {
            return valRes;
        }

        return sendSuccess(res, TrackModel.reviewTrackByAdmin(trackId, {status, rejectionReason: rejection_reason}));
    } catch (error) {
        printError(error);
        return sendError(res, 500, "Gặp lỗi khi review nhạc");
    }
};