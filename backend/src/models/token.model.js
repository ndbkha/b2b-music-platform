const db = require("../config/db");

const TokenModel = {
    async createRefreshToken({ userId, tokenHash, userAgent, ipAddress }) {
        const result = await db.query(
            `INSERT INTO refresh_tokens (user_id, token_hash, user_agent, ip_address, is_revoked, expires_at)
       VALUES ($1, $2, $3, $4, FALSE, CURRENT_TIMESTAMP + INTERVAL '7 days')
       RETURNING *`,
            [userId, tokenHash, userAgent, ipAddress],
        );
        return result.rows[0];
    },

    async findRefreshTokenWithUser(tokenHash) {
        const result = await db.query(
            `SELECT rt.*, u.id AS uid, u.email, u.full_name, u.role, u.is_active
       FROM refresh_tokens rt
       JOIN users u ON rt.user_id = u.id
       WHERE rt.token_hash = $1`,
            [tokenHash],
        );
        return result.rows[0] || null;
    },

    async revokeRefreshTokenById(id) {
        await db.query("UPDATE refresh_tokens SET is_revoked = TRUE WHERE id = $1", [id]);
    },

    async revokeRefreshTokenByHash(tokenHash) {
        await db.query("UPDATE refresh_tokens SET is_revoked = TRUE WHERE token_hash = $1", [tokenHash]);
    },

    async revokeAllUserRefreshTokens(userId) {
        await db.query("UPDATE refresh_tokens SET is_revoked = TRUE WHERE user_id = $1", [userId]);
    },

    async invalidateOldPasswordResetTokens(userId) {
        await db.query("UPDATE password_reset_tokens SET is_used = TRUE WHERE user_id = $1 AND is_used = FALSE", [
            userId,
        ]);
    },

    async createPasswordResetToken({ userId, tokenHash }) {
        const result = await db.query(
            `INSERT INTO password_reset_tokens (user_id, token_hash, is_used, expires_at)
       VALUES ($1, $2, FALSE, CURRENT_TIMESTAMP + INTERVAL '15 minutes')
       RETURNING *`,
            [userId, tokenHash],
        );
        return result.rows[0];
    },

    async findValidPasswordResetToken(tokenHash) {
        const result = await db.query(
            `SELECT * FROM password_reset_tokens
       WHERE token_hash = $1 AND is_used = FALSE AND expires_at >= CURRENT_TIMESTAMP`,
            [tokenHash],
        );
        return result.rows[0] || null;
    },

    async markPasswordResetTokenUsed(id) {
        await db.query("UPDATE password_reset_tokens SET is_used = TRUE WHERE id = $1", [id]);
    },
};

module.exports = TokenModel;
