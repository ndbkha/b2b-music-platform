const Cart = require("../../models/cart.model");
const SubscriptionModel = require("../../models/subscription.model");

const sendError = (res, status, message) => {
    return res.status(status).json({
        success: false,
        error: message,
        message,
    });
};

const toPositiveInt = (value) => {
    if (typeof value === "number" && Number.isInteger(value) && value > 0) {
        return value;
    }
    if (typeof value === "string" && /^\d+$/.test(value.trim())) {
        const parsed = Number(value.trim());
        return parsed > 0 ? parsed : null;
    }
    return null;
};

const parseMonths = (value) => {
    const months = toPositiveInt(value);
    if (months === null || months < 1 || months > 12) return null;
    return months;
};

const handleDbError = (res, error, logContext) => {
    console.error(`[${logContext} Error]:`, error);

    switch (error.code) {
        case "23503":
            return sendError(res, 400, "Bản nhạc không tồn tại hoặc đã bị xóa khỏi hệ thống");
        case "23514":
            return sendError(res, 400, "Số tháng thuê phải là số nguyên từ 1 đến 12");
        case "22P02":
            return sendError(res, 400, "Dữ liệu gửi lên không hợp lệ");
        default:
            return sendError(res, 500, "Lỗi máy chủ khi xử lý giỏ hàng");
    }
};

const findCartItem = (cart, trackId) => {
    return cart.items.find((item) => item.track_id === trackId) || null;
};

exports.getCart = async (req, res) => {
    try {
        const cart = await Cart.getCartByUserId(req.user.id);
        return res.status(200).json({
            success: true,
            data: cart,
        });
    } catch (error) {
        return handleDbError(res, error, "Get Cart");
    }
};

exports.addToCart = async (req, res) => {
    try {
        const trackId = toPositiveInt(req.body?.track_id);
        if (trackId === null) {
            return sendError(res, 400, "track_id phải là số nguyên dương");
        }

        const months = parseMonths(req.body?.months);
        if (months === null) {
            return sendError(res, 400, "months phải là số nguyên từ 1 đến 12");
        }

        const track = await Cart.findTrackForCart(trackId);
        if (!track) {
            return sendError(res, 404, "Bản nhạc không tồn tại");
        }
        if (track.status !== "APPROVED") {
            return sendError(res, 400, "Bản nhạc chưa được duyệt hoặc đã bị từ chối, không thể thêm vào giỏ hàng");
        }

        const activeLicense = await SubscriptionModel.findActiveSubscription(req.user.id, trackId);
        if (activeLicense) {
            return sendError(res, 409, "Bạn đã sở hữu bản quyền đang hoạt động của bản nhạc này");
        }

        await Cart.upsertItem(req.user.id, { trackId, months });

        const cart = await Cart.getCartByUserId(req.user.id);
        return res.status(200).json({
            success: true,
            message: "Đã thêm bản nhạc vào giỏ hàng",
            data: {
                item: findCartItem(cart, trackId),
                cart,
            },
        });
    } catch (error) {
        return handleDbError(res, error, "Add To Cart");
    }
};

exports.deleteCart = async (req, res) => {
    try {
        const removedItems = await Cart.clearCart(req.user.id);
        return res.status(200).json({
            success: true,
            message:
                removedItems > 0
                    ? `Đã xóa ${removedItems} bản nhạc khỏi giỏ hàng`
                    : "Giỏ hàng đã trống",
            data: { removed_items: removedItems },
        });
    } catch (error) {
        return handleDbError(res, error, "Clear Cart");
    }
};

exports.updateTrackMonth = async (req, res) => {
    try {
        const trackId = toPositiveInt(req.params?.trackId);
        if (trackId === null) {
            return sendError(res, 400, "trackId phải là số nguyên dương");
        }

        const months = parseMonths(req.body?.months);
        if (months === null) {
            return sendError(res, 400, "months phải là số nguyên từ 1 đến 12");
        }

        const updatedItem = await Cart.updateMonths(req.user.id, trackId, months);
        if (!updatedItem) {
            return sendError(res, 404, "Bản nhạc không có trong giỏ hàng");
        }

        const cart = await Cart.getCartByUserId(req.user.id);
        return res.status(200).json({
            success: true,
            message: "Đã cập nhật số tháng thuê bản nhạc",
            data: {
                item: findCartItem(cart, trackId),
                cart,
            },
        });
    } catch (error) {
        return handleDbError(res, error, "Update Cart Item");
    }
};

exports.removeTrackFromCart = async (req, res) => {
    try {
        const trackId = toPositiveInt(req.params?.trackId);
        if (trackId === null) {
            return sendError(res, 400, "trackId phải là số nguyên dương");
        }

        const removed = await Cart.removeItem(req.user.id, trackId);
        if (!removed) {
            return sendError(res, 404, "Bản nhạc không có trong giỏ hàng");
        }

        return res.status(200).json({
            success: true,
            message: "Đã xóa bản nhạc khỏi giỏ hàng",
            data: { track_id: trackId },
        });
    } catch (error) {
        return handleDbError(res, error, "Remove Cart Item");
    }
};
