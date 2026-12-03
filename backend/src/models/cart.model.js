const db = require("../config/db");

const CartModel = {
    async getCartByUserId(userId, executor = db) {
        const result = await executor.query(
            `SELECT 
          ci.id AS cart_item_id,
          ci.track_id,
          ci.months,
          ci.updated_at,
          tr.title,
          tr.artist_id,
          tr.artist_name,
          tr.genre,
          tr.duration_seconds,
          tr.thumbnail_url,
          tr.current_monthly_price,
          (tr.current_monthly_price * ci.months)::NUMERIC(12, 2) AS subtotal
       FROM cart_items ci
       JOIN tracks tr ON ci.track_id = tr.id
       WHERE ci.user_id = $1 AND tr.status = 'APPROVED'
       ORDER BY ci.created_at ASC`,
            [userId],
        );

        const items = result.rows.map((row) => ({
            ...row,
            months: Number(row.months),
            current_monthly_price: Number(row.current_monthly_price),
            subtotal: Number(row.subtotal),
        }));
        const totalCartAmount = items.reduce((sum, item) => sum + item.subtotal, 0);

        return {
            user_id: userId,
            items,
            total_items: items.length,
            total_cart_amount: Number(totalCartAmount.toFixed(2)),
        };
    },

    async lockCartItems(userId, executor = db) {
        const result = await executor.query("SELECT id FROM cart_items WHERE user_id = $1 FOR UPDATE", [userId]);
        return result.rowCount;
    },

    async findTrackForCart(trackId) {
        const result = await db.query(
            "SELECT id, title, status, current_monthly_price FROM tracks WHERE id = $1",
            [trackId],
        );
        return result.rows[0] || null;
    },

    async upsertItem(userId, { trackId, months = 1 }) {
        const result = await db.query(
            `INSERT INTO cart_items (user_id, track_id, months)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, track_id)
       DO UPDATE SET months = EXCLUDED.months, updated_at = CURRENT_TIMESTAMP
       RETURNING *`,
            [userId, trackId, months],
        );
        return result.rows[0];
    },

    async updateMonths(userId, trackId, months) {
        const result = await db.query(
            `UPDATE cart_items
       SET months = $1, updated_at = CURRENT_TIMESTAMP
       WHERE user_id = $2 AND track_id = $3
       RETURNING *`,
            [months, userId, trackId],
        );
        return result.rows[0] || null;
    },

    async removeItem(userId, trackId) {
        const result = await db.query("DELETE FROM cart_items WHERE user_id = $1 AND track_id = $2 RETURNING id", [
            userId,
            trackId,
        ]);
        return result.rowCount > 0;
    },

    async clearCart(userId) {
        const result = await db.query("DELETE FROM cart_items WHERE user_id = $1 RETURNING id", [userId]);
        return result.rowCount;
    },
};

module.exports = CartModel;
