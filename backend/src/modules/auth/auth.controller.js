const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("node:crypto");
const UserModel = require("../../models/user.model");
const TokenModel = require("../../models/token.model");
const { normalizeRole } = require("../../middlewares/auth.middleware");

const JWT_SECRET = process.env.JWT_SECRET || "local-development-secret";
const ACCESS_TOKEN_EXPIRES_IN = "1h";
const ACCESS_TOKEN_EXPIRES_SECONDS = 3600;
const REFRESH_TOKEN_DAYS = 7;
const REFRESH_COOKIE_MAX_AGE = REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000;

const sendError = (res, status, message) => {
    return res.status(status).json({
        success: false,
        error: message,
        message,
    });
};

const generateAccessToken = (user) => {
    return jwt.sign(
        {
            sub: user.id,
            email: user.email,
            role: user.role,
        },
        JWT_SECRET,
        { expiresIn: ACCESS_TOKEN_EXPIRES_IN },
    );
};

const issueRefreshToken = async (userId, req) => {
    const rawToken = "rt_" + crypto.randomBytes(40).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
    const userAgent = req.headers["user-agent"] || "unknown";
    const ipAddress = req.ip || req.socket?.remoteAddress || "127.0.0.1";

    await TokenModel.createRefreshToken({
        userId,
        tokenHash,
        userAgent,
        ipAddress,
    });

    return rawToken;
};

const setRefreshTokenCookie = (res, rawToken) => {
    res.cookie("refreshToken", rawToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/api/auth",
        maxAge: REFRESH_COOKIE_MAX_AGE,
    });
};

const register = async (req, res) => {
    try {
        const {
            email,
            password,
            full_name,
            role = "BUSINESS",
            business_name = null,
            tax_code = null,
            business_address = null,
            artist_name = null,
            bank_name = null,
            bank_account_number = null,
        } = req.body;

        if (!email || !password || !full_name) {
            return sendError(res, 400, "Vui lòng nhập đầy đủ email, password và full_name");
        }

        const normalizedRole = normalizeRole(role);
        if (!["BUSINESS", "ARTIST"].includes(normalizedRole)) {
            return sendError(res, 400, "Role đăng ký chỉ nhận giá trị BUSINESS hoặc ARTIST");
        }

        const emailExists = await UserModel.existsByEmail(email);
        if (emailExists) {
            return sendError(res, 409, "Email này đã được đăng ký trên hệ thống");
        }

        const passwordHash = await bcrypt.hash(password, 10);

        const newUser = await UserModel.create({
            email,
            passwordHash,
            fullName: full_name,
            role: normalizedRole,
            businessName: business_name,
            taxCode: tax_code,
            businessAddress: business_address,
            artistName: artist_name || (normalizedRole === "ARTIST" ? full_name.trim() : null),
            bankName: bank_name,
            bankAccountNumber: bank_account_number,
        });

        const accessToken = generateAccessToken(newUser);
        const refreshToken = await issueRefreshToken(newUser.id, req);
        setRefreshTokenCookie(res, refreshToken);

        return res.status(201).json({
            success: true,
            message: "Đăng ký tài khoản thành công",
            data: {
                accessToken,
                expiresIn: ACCESS_TOKEN_EXPIRES_SECONDS,
                user: newUser,
            },
        });
    } catch (err) {
        console.error("[Register Error]:", err);
        return sendError(res, 500, "Lỗi máy chủ khi đăng ký tài khoản");
    }
};

const login = async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return sendError(res, 400, "Vui lòng nhập email và mật khẩu");
        }

        const user = await UserModel.findByEmailWithPassword(email);
        if (!user) {
            return sendError(res, 401, "Email hoặc mật khẩu không chính xác");
        }

        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) {
            return sendError(res, 401, "Email hoặc mật khẩu không chính xác");
        }

        if (!user.is_active) {
            return sendError(res, 403, "Tài khoản của bạn đã bị Admin khóa do vi phạm chính sách");
        }

        const accessToken = generateAccessToken(user);
        const refreshToken = await issueRefreshToken(user.id, req);
        setRefreshTokenCookie(res, refreshToken);

        delete user.password_hash;

        return res.status(200).json({
            success: true,
            message: "Đăng nhập thành công",
            data: {
                accessToken,
                expiresIn: ACCESS_TOKEN_EXPIRES_SECONDS,
                user,
            },
        });
    } catch (err) {
        console.error("[Login Error]:", err);
        return sendError(res, 500, "Lỗi máy chủ khi đăng nhập");
    }
};

const refresh = async (req, res) => {
    try {
        const rawRefreshToken = req.cookies?.refreshToken;
        if (!rawRefreshToken) {
            return sendError(res, 401, "Không tìm thấy Refresh Token trong HttpOnly Cookie");
        }

        const tokenHash = crypto.createHash("sha256").update(rawRefreshToken).digest("hex");
        const storedToken = await TokenModel.findRefreshTokenWithUser(tokenHash);

        if (!storedToken) {
            res.clearCookie("refreshToken", { path: "/api/auth" });
            return sendError(res, 401, "Refresh Token không hợp lệ");
        }

        if (storedToken.is_revoked || new Date(storedToken.expires_at) < new Date()) {
            res.clearCookie("refreshToken", { path: "/api/auth" });
            return sendError(res, 401, "Refresh Token đã hết hạn hoặc đã bị thu hồi, vui lòng đăng nhập lại");
        }

        if (!storedToken.is_active) {
            await TokenModel.revokeAllUserRefreshTokens(storedToken.uid);
            res.clearCookie("refreshToken", { path: "/api/auth" });
            return sendError(res, 403, "Tài khoản đã bị khóa do vi phạm chính sách");
        }

        await TokenModel.revokeRefreshTokenById(storedToken.id);

        const newAccessToken = generateAccessToken({
            id: storedToken.uid,
            email: storedToken.email,
            role: storedToken.role,
        });
        const newRefreshToken = await issueRefreshToken(storedToken.uid, req);
        setRefreshTokenCookie(res, newRefreshToken);

        return res.status(200).json({
            success: true,
            message: "Làm mới Access Token thành công",
            data: {
                accessToken: newAccessToken,
                expiresIn: ACCESS_TOKEN_EXPIRES_SECONDS,
            },
        });
    } catch (err) {
        console.error("[Refresh Token Error]:", err);
        return sendError(res, 500, "Lỗi máy chủ khi làm mới token");
    }
};

const logout = async (req, res) => {
    try {
        const rawRefreshToken = req.cookies?.refreshToken;
        if (rawRefreshToken) {
            const tokenHash = crypto.createHash("sha256").update(rawRefreshToken).digest("hex");
            await TokenModel.revokeRefreshTokenByHash(tokenHash);
        }
        res.clearCookie("refreshToken", { path: "/api/auth" });
        return res.status(200).json({
            success: true,
            message: "Đã đăng xuất thành công",
        });
    } catch (err) {
        console.error("[Logout Error]:", err);
        return sendError(res, 500, "Lỗi máy chủ khi đăng xuất");
    }
};

const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;
        if (!email) {
            return sendError(res, 400, "Vui lòng nhập địa chỉ email");
        }

        const user = await UserModel.findByEmailWithPassword(email);
        if (!user) {
            return sendError(res, 404, "Không tìm thấy tài khoản với địa chỉ email này");
        }

        if (!user.is_active) {
            return sendError(res, 403, "Tài khoản này đã bị khóa do vi phạm chính sách");
        }

        await TokenModel.invalidateOldPasswordResetTokens(user.id);

        const rawResetToken = "rst_" + crypto.randomBytes(24).toString("hex");
        const tokenHash = crypto.createHash("sha256").update(rawResetToken).digest("hex");

        await TokenModel.createPasswordResetToken({
            userId: user.id,
            tokenHash,
        });

        return res.status(200).json({
            success: true,
            message: "Đã tạo mã khôi phục mật khẩu (Hiệu lực 15 phút)",
            data: {
                resetToken: rawResetToken,
                expiresInSeconds: 900,
            },
        });
    } catch (err) {
        console.error("[Forgot Password Error]:", err);
        return sendError(res, 500, "Lỗi máy chủ khi xử lý quên mật khẩu");
    }
};

const resetPassword = async (req, res) => {
    try {
        const { token, new_password } = req.body;
        if (!token || !new_password) {
            return sendError(res, 400, "Vui lòng cung cấp mã token và mật khẩu mới");
        }

        const tokenHash = crypto.createHash("sha256").update(token.trim()).digest("hex");
        const resetRecord = await TokenModel.findValidPasswordResetToken(tokenHash);

        if (!resetRecord) {
            return sendError(res, 400, "Mã khôi phục không hợp lệ hoặc đã hết hạn (15 phút)");
        }

        const newHash = await bcrypt.hash(new_password, 10);
        await UserModel.updatePassword(resetRecord.user_id, newHash);
        await TokenModel.markPasswordResetTokenUsed(resetRecord.id);
        await TokenModel.revokeAllUserRefreshTokens(resetRecord.user_id);

        return res.status(200).json({
            success: true,
            message: "Đặt lại mật khẩu thành công. Vui lòng đăng nhập bằng mật khẩu mới.",
        });
    } catch (err) {
        console.error("[Reset Password Error]:", err);
        return sendError(res, 500, "Lỗi máy chủ khi đặt lại mật khẩu");
    }
};

const getMe = async (req, res) => {
    return res.status(200).json({
        success: true,
        data: req.user,
    });
};

const updateProfile = async (req, res) => {
    try {
        const { full_name, business_name, tax_code, business_address, artist_name, bank_name, bank_account_number } =
            req.body;

        const updatedUser = await UserModel.updateProfile(req.user.id, {
            fullName: full_name,
            businessName: business_name,
            taxCode: tax_code,
            businessAddress: business_address,
            artistName: artist_name,
            bankName: bank_name,
            bankAccountNumber: bank_account_number,
        });

        return res.status(200).json({
            success: true,
            message: "Cập nhật hồ sơ thành công",
            data: updatedUser,
        });
    } catch (err) {
        console.error("[Update Profile Error]:", err);
        return sendError(res, 500, "Lỗi máy chủ khi cập nhật hồ sơ");
    }
};

const changePassword = async (req, res) => {
    try {
        const { current_password, new_password } = req.body;
        if (!current_password || !new_password) {
            return sendError(res, 400, "Vui lòng nhập mật khẩu hiện tại và mật khẩu mới");
        }

        const currentHash = await UserModel.getPasswordHashById(req.user.id);
        const isMatch = await bcrypt.compare(current_password, currentHash);
        if (!isMatch) {
            return sendError(res, 400, "Mật khẩu hiện tại không chính xác");
        }

        const newHash = await bcrypt.hash(new_password, 10);
        await UserModel.updatePassword(req.user.id, newHash);
        await TokenModel.revokeAllUserRefreshTokens(req.user.id);

        return res.status(200).json({
            success: true,
            message: "Đổi mật khẩu thành công. Các phiên đăng nhập cũ đã được thu hồi.",
        });
    } catch (err) {
        console.error("[Change Password Error]:", err);
        return sendError(res, 500, "Lỗi máy chủ khi đổi mật khẩu");
    }
};

module.exports = {
    register,
    login,
    refresh,
    logout,
    forgotPassword,
    resetPassword,
    getMe,
    updateProfile,
    changePassword,
};
