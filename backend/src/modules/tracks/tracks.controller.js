const TrackModel = require('../../models/track.model')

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
        
        const { tierId, basePrice, description, isActive } = req.body;
        
        if (!tierId) {
            return sendError(res, 400, "Thiếu tierId");
        }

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
        return sendSuccess(TrackModel.findAllApproved(req.body));
    } catch (error) {
        printError(error);
        return sendError(res, 500, "Gặp lỗi khi tìm các bản nhạc được duyệt");
    }
}

exports.findById = async (req, res) => {
    try {
        const { trackId, userId } = req.body;

        if (!trackId) {
            return sendError(res, 400, "Yêu cầu ID bản nhạc");
        }

        return sendSuccess(res, TrackModel.findById({trackId, userId}));
    } catch (error) {
        printError(error);
        return sendError(res, 500, "Gặp lỗi khi tìm nhạc qua ID");
    }
};

exports.create = async (req, res) => {
    try {
        const { artistId, tierId, title, artistName, thumbnailUrl, audioR2Key, filePath } = req.body;

        const valRes = validateRequirement(res, {
            artistId,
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

        return sendSuccess(res, TrackModel.create(req.body));
    } catch (error) {
        printError(error);
        return sendError(res, 500, "Gặp lỗi khi tạo nhạc");
    }
};

exports.findByArtistId = async (req, res) => {
    try {
        const { artistId } = req.body;
        
        if (!artistId) {
            return sendError(res, 400, "Thiếu artistId");
        }

        return sendSuccess(res, TrackModel.findByArtistId(artistId));
    } catch (error) {
        printError(error);
        return sendError(res, 500, "Gặp lỗi khi tìm qua ID của nhạc sĩ");
    }
};

exports.updateMetadataByArtist = async (res, req) => {
    try {
        const { trackId, artistId } = req.body;

        const valRes = validateRequirement(res, {trackId, artistId});
        if (valRes) {
            return valRes;
        }

        return sendSuccess(res, TrackModel.updateMetadataByArtist(req.body));
    } catch (error) {
        printError(error);
        return sendError(res, 500, "Gặp lỗi khi cập nhật metadata cho nhạc");
    }
};

exports.updatePricingByArtist = async (req, res) => {
    try {
        const { trackId, artistId, tierId, discountPercent } = req.body;

        const valRes = validateRequirement(res, {trackId, artistId, tierId, discountPercent});
        if (valRes) {
            return valRes;
        }

        return sendSuccess(res, TrackModel.updatePricingByArtist(trackId, artistId, {tierId, discountPercent}));

    } catch (error) {
        printError(error);
        return sendError(res, 500, "Gặp lỗi khi cập nhật pricing cho nhạc");
    }
};

exports.findAllForAdmin = async (req, res) => {
    try {
        return sendSuccess(res, TrackModel.findAllForAdmin(req.body));
    } catch (error) {
        printError(error);
        return sendError(res, 500, "Gặp lỗi khi tìm kiếm");
    }
};

exports.reviewTrackByAdmin = async (req, res) => {
    try {
        const { trackId, status, rejectionReason } = req.body;

        const valRes = validateRequirement(res, {trackId, status});
        if (valRes) {
            return valRes;
        }

        return sendSuccess(res, TrackModel.reviewTrackByAdmin(trackId, {status, rejectionReason}));
    } catch (error) {
        printError(error);
        return sendError(res, 500, "Gặp lỗi khi review nhạc");
    }
};