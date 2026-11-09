const db = require("../config/db");

const PlaylistModel = {
    async findByUserId(userId) {
        const result = await db.query(
            `SELECT 
          p.*,
          COUNT(pt.id)::INT AS total_tracks
       FROM playlists p
       LEFT JOIN playlist_tracks pt ON p.id = pt.playlist_id
       WHERE p.user_id = $1
       GROUP BY p.id
       ORDER BY p.created_at DESC`,
            [userId],
        );
        return result.rows;
    },

    async findByIdWithTracks(playlistId, userId) {
        const playlistRes = await db.query("SELECT * FROM playlists WHERE id = $1 AND user_id = $2", [
            playlistId,
            userId,
        ]);
        if (playlistRes.rowCount === 0) return null;

        const tracksRes = await db.query(
            `SELECT 
          pt.position,
          pt.added_at,
          tr.id AS track_id,
          tr.title,
          tr.artist_name,
          tr.genre,
          tr.duration_seconds,
          tr.thumbnail_url,
          tr.preview_start_seconds,
          tr.preview_duration_seconds,
          tr.current_monthly_price,
          CASE WHEN EXISTS (
            SELECT 1 FROM subscriptions s
            WHERE s.track_id = tr.id AND s.user_id = $2 AND s.status = 'ACTIVE'
          ) THEN TRUE ELSE FALSE END AS is_licensed_by_me
       FROM playlist_tracks pt
       JOIN tracks tr ON pt.track_id = tr.id
       WHERE pt.playlist_id = $1
       ORDER BY pt.position ASC, pt.added_at ASC`,
            [playlistId, userId],
        );

        return {
            ...playlistRes.rows[0],
            tracks: tracksRes.rows,
        };
    },

    async create(userId, { name, description = null }) {
        const result = await db.query(
            `INSERT INTO playlists (user_id, name, description)
       VALUES ($1, $2, $3)
       RETURNING *`,
            [userId, name.trim(), description],
        );
        return result.rows[0];
    },

    async deleteById(playlistId, userId) {
        const result = await db.query("DELETE FROM playlists WHERE id = $1 AND user_id = $2 RETURNING id", [
            playlistId,
            userId,
        ]);
        return result.rowCount > 0;
    },

    async addTrack(playlistId, userId, { trackId, position = null }) {
        const ownerCheck = await db.query("SELECT id FROM playlists WHERE id = $1 AND user_id = $2", [
            playlistId,
            userId,
        ]);
        if (ownerCheck.rowCount === 0) return null;

        let targetPos = position;
        if (!targetPos) {
            const maxPosRes = await db.query(
                "SELECT COALESCE(MAX(position), 0) + 1 AS next_pos FROM playlist_tracks WHERE playlist_id = $1",
                [playlistId],
            );
            targetPos = maxPosRes.rows[0].next_pos;
        }

        const result = await db.query(
            `INSERT INTO playlist_tracks (playlist_id, track_id, position)
       VALUES ($1, $2, $3)
       ON CONFLICT (playlist_id, track_id)
       DO UPDATE SET position = EXCLUDED.position
       RETURNING *`,
            [playlistId, trackId, targetPos],
        );
        return result.rows[0];
    },

    async removeTrack(playlistId, userId, trackId) {
        const ownerCheck = await db.query("SELECT id FROM playlists WHERE id = $1 AND user_id = $2", [
            playlistId,
            userId,
        ]);
        if (ownerCheck.rowCount === 0) return false;

        const result = await db.query(
            "DELETE FROM playlist_tracks WHERE playlist_id = $1 AND track_id = $2 RETURNING id",
            [playlistId, trackId],
        );
        return result.rowCount > 0;
    },
};

module.exports = PlaylistModel;
