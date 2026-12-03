const TrackModel = require('../../models/track.model');
const PlayHistoryModel = require('../../models/play-history.model');
const PlaylistModel = require('../../models/playlist.model');
const SubscriptionModel = require('../../models/subscription.model');

const printError = (error) => {
    console.log("[Tracks Error]", error)
};

// Storage locations are for the stream service, never browser metadata.
const publicTrack = (value, includeRights = false) => {
    if (!value || typeof value !== 'object') return value;
    const { file_path, audio_r2_key, ...visible } = value;
    if(includeRights)return visible;
    const {auth_doc_id,auth_doc_url,rights_splits,rights_attested_at,rights_reviewed_by,...publicFields}=visible;
    return publicFields;
};
const sendSuccess = (res, data, includeRights = false) => {
    return res.status(200).json({
        success: true,
        data: Array.isArray(data) ? data.map(row=>publicTrack(row,includeRights)) : publicTrack(data,includeRights)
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
    let missingFields = [];

    for (const [key, value] of Object.entries(requiredFields)) {
        // undefined/null/empty mean "not provided" — but 0 (e.g. a 0% discount) is a valid value.
        if (value === undefined || value === null || value === "") {
            missingFields.push(key);
        }
    }

    if (missingFields.length) {
        return sendError(res, 400, `Thiếu các trường ${missingFields}`);
    }

    return null;
}

exports.recordPlay = async (req, res) => {
    try {
        const userId = req.user.id;
        const { track_id } = req.body;
        const listened_seconds = req.body.listened_seconds ?? req.body.played_seconds;

        if (!Number.isFinite(listened_seconds) || listened_seconds < 30 || listened_seconds > 86400) {
            return sendError(res, 400, "Thời lượng nghe phải đạt tối thiểu 30 giây mới được tính là hợp lệ");
        }

        if (!/^[1-9]\d*$/.test(String(track_id)) || !Number.isSafeInteger(Number(track_id)) || Number(track_id) > 2147483647) {
            return sendError(res, 400, "Yêu cầu ID của bản nhạc");
        }

        const track = await TrackModel.findById(Number(track_id));
        if (!track || track.status !== 'APPROVED') return sendError(res, 404, 'Bài nhạc không tồn tại');
        if (!(await SubscriptionModel.findActiveSubscription(userId, Number(track_id)))) {
            return sendError(res, 403, 'Không có bản quyền phát bài nhạc');
        }
        return sendSuccess(res, await PlayHistoryModel.recordPlay({ userId, trackId: Number(track_id), listenedSeconds: Math.floor(listened_seconds) }));
    } catch (error) {
        printError(error);
        return sendError(res, 500, "Gặp lỗi khi ghi nhận lượt nghe");
    }
};

exports.findAllActivePricingTiers = async (req, res) => {
    try {
        const tiers = await TrackModel.findAllActivePricingTiers();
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
        
        // is_active is a real boolean toggle, so "provided" means !== undefined
        // (false is a valid value: it deactivates the tier).
        const { base_price, description, is_active } = req.body;

        if (base_price === undefined && description === undefined && is_active === undefined) {
            return sendError(res, 400, `Input body không chứa thay đổi nào cho tier ${tierId}`);
        }

        const data = await TrackModel.updatePricingTierByAdmin(tierId, {basePrice: base_price, description, isActive: is_active});

        return sendSuccess(res, data);
    } catch (error) {
        printError(error);
        return sendError(res, 500, "Gặp lỗi khi cập nhật pricing tier")
    }
};

exports.findAllApproved = async (req, res) => {
    try {
        return sendSuccess(res, await TrackModel.findAllApproved(req.query));
    } catch (error) {
        printError(error);
        return sendError(res, 500, "Gặp lỗi khi tìm các bản nhạc được duyệt");
    }
}

exports.findById = async (req, res) => {
    try {
        const { trackId } = req.params;
        const userId = null;

        if (req.user) {
            userId = req.user.id;
        }

        return sendSuccess(res, await TrackModel.findById(trackId, userId));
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

        return sendSuccess(res, await TrackModel.create({ artistId, ...req.body }));
    } catch (error) {
        printError(error);
        return sendError(res, 500, "Gặp lỗi khi tạo nhạc");
    }
};

exports.findByArtistId = async (req, res) => {
    try {
        const artistId = req.user.id;
        return sendSuccess(res, await TrackModel.findByArtistId(artistId),true);
    } catch (error) {
        printError(error);
        return sendError(res, 500, "Gặp lỗi khi tìm nhạc");
    }
};

exports.updateMetadataByArtist = async (req, res) => {
    try {
        const artistId = req.user.id;
        const { trackId } = req.params;

        return sendSuccess(res, await TrackModel.updateMetadataByArtist(trackId, artistId, req.body));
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

        // Guard the DB constraint (discount in 0–100, valid tier) so a bad
        // value returns 400 instead of a 500 from the CHECK clause.
        const discount = Number(discount_percent);
        if (!Number.isFinite(discount) || discount < 0 || discount > 100) {
            return sendError(res, 400, "Chiết khấu phải là số trong khoảng 0-100%");
        }
        if (!Number.isSafeInteger(Number(tier_id))) {
            return sendError(res, 400, "ID của hạng giá (tier_id) không hợp lệ");
        }

        return sendSuccess(res, await TrackModel.updatePricingByArtist(trackId, artistId, {tierId: tier_id, discountPercent: discount_percent}));

    } catch (error) {
        printError(error);
        return sendError(res, 500, "Gặp lỗi khi cập nhật pricing cho nhạc");
    }
};

exports.findAllForAdmin = async (req, res) => {
    try {
        return sendSuccess(res, await TrackModel.findAllForAdmin(req.query),true);
    } catch (error) {
        printError(error);
        return sendError(res, 500, "Gặp lỗi khi tìm kiếm");
    }
};

exports.reviewTrackByAdmin = async (req, res) => {
    try {
        const { trackId } = req.params;
        const { status, rejection_reason } = req.body;

        const valRes = validateRequirement(res, {trackId, status});
        if (valRes) {
            return valRes;
        }

        return sendSuccess(res, await TrackModel.reviewTrackByAdmin(trackId, {status, rejectionReason: rejection_reason, rightsConfirmed:req.body.rights_confirmed, reviewedBy:req.user.id}));
    } catch (error) {
        if(!error.status)printError(error);
        return sendError(res, error.status || 500, error.status ? error.message : "Gặp lỗi khi review nhạc");
    }
};

exports.getArtistDashboard = async (req, res) => {
    try {
        const userId = req.user.id;
        return sendSuccess(res, await PlayHistoryModel.getArtistDashboard(userId));
    } catch (error) {
        printError(error);
        return sendError(res, 500, "Gặp lỗi khi trả về dashboard");
    }
};
