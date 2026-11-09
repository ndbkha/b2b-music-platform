const jwt = require("jsonwebtoken");
const UserModel = require("../models/user.model");

const JWT_SECRET = process.env.JWT_SECRET || "local-development-secret";

const normalizeRole = (rawRole) => {
    if (!rawRole || typeof rawRole !== "string") return "BUSINESS";
    const upper = rawRole.trim().toUpperCase();
    if (upper === "CLIENT" || upper === "BUSINESS") return "BUSINESS";
    if (upper === "ARTIST") return "ARTIST";
    if (upper === "ADMIN") return "ADMIN";
    return upper;
};

const verifyAccessToken = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                error: "Thiếu hoặc sai định dạng Access Token (Yêu cầu Bearer Token)",
                message: "Thiếu hoặc sai định dạng Access Token (Yêu cầu Bearer Token)",
            });
        }

        const token = authHeader.split(" ")[1];
        const decoded = jwt.verify(token, JWT_SECRET);

        const user = await UserModel.findById(decoded.sub);
        if (!user) {
            return res.status(401).json({
                success: false,
                error: "Tài khoản không tồn tại trong hệ thống",
                message: "Tài khoản không tồn tại trong hệ thống",
            });
        }

        if (!user.is_active) {
            return res.status(403).json({
                success: false,
                error: "Tài khoản của bạn đã bị khóa do vi phạm chính sách nền tảng",
                message: "Tài khoản của bạn đã bị khóa do vi phạm chính sách nền tảng",
            });
        }

        req.user = user;
        next();
    } catch (err) {
        if (err.name === "TokenExpiredError") {
            return res.status(401).json({
                success: false,
                code: "TOKEN_EXPIRED",
                error: "Access Token đã hết hạn (1h), vui lòng gọi /api/auth/refresh",
                message: "Access Token đã hết hạn (1h), vui lòng gọi /api/auth/refresh",
            });
        }
        return res.status(401).json({
            success: false,
            error: "Access Token không hợp lệ",
            message: "Access Token không hợp lệ",
        });
    }
};

const optionalAuth = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            req.user = null;
            return next();
        }
        const token = authHeader.split(" ")[1];
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = await UserModel.findActiveById(decoded.sub);
        next();
    } catch {
        req.user = null;
        next();
    }
};

const requireRoles = (...allowedRoles) => {
    const normalizedAllowed = allowedRoles.map((r) => normalizeRole(r));
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                error: "Chưa xác thực người dùng",
                message: "Chưa xác thực người dùng",
            });
        }
        const userRole = normalizeRole(req.user.role);
        if (!normalizedAllowed.includes(userRole)) {
            return res.status(403).json({
                success: false,
                error: `Quyền truy cập bị từ chối. Yêu cầu quyền: ${normalizedAllowed.join(" hoặc ")}`,
                message: `Quyền truy cập bị từ chối. Yêu cầu quyền: ${normalizedAllowed.join(" hoặc ")}`,
            });
        }
        next();
    };
};

module.exports = {
    normalizeRole,
    verifyAccessToken,
    optionalAuth,
    requireRoles,
};
