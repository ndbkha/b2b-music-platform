const db = require("../config/db");

const TrackModel = {
    async findAllActivePricingTiers() {
        const result = await db.query(
            `SELECT id, tier_code, tier_name, base_price, description, is_active, updated_at
       FROM pricing_tiers
       WHERE is_active = TRUE
       ORDER BY base_price ASC`,
        );
        return result.rows;
    },

    async findPricingTierById(tierId) {
        const result = await db.query("SELECT * FROM pricing_tiers WHERE id = $1", [tierId]);
        return result.rows[0] || null;
    },

    async updatePricingTierByAdmin(tierId, { basePrice, description, isActive }) {
        const result = await db.query(
            `UPDATE pricing_tiers
       SET base_price = COALESCE($1, base_price),
           description = COALESCE($2, description),
           is_active = COALESCE($3, is_active),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $4
       RETURNING *`,
            [basePrice, description, isActive, tierId],
        );
        return result.rows[0] || null;
    },

    async findAllApproved({ userId = null, search = "", genre = "", tierCode = "" }) {
        await db.query("SELECT fn_sync_subscription_lifecycle()");
        const result = await db.query(
            `SELECT 
          tr.id, tr.artist_id, tr.tier_id, pt.tier_code, pt.tier_name,
          tr.title, tr.artist_name, tr.genre, tr.duration_seconds,
          tr.preview_start_seconds, tr.preview_duration_seconds,
          tr.base_monthly_price, tr.discount_percent, tr.current_monthly_price,
          tr.thumbnail_url, tr.thumbnail_public_id, tr.audio_r2_key, tr.file_path,
          tr.status, tr.total_plays, tr.created_at,
          CASE WHEN EXISTS (
            SELECT 1 FROM subscriptions s
            WHERE s.track_id = tr.id AND s.user_id = $1 AND s.status = 'ACTIVE'
          ) THEN TRUE ELSE FALSE END AS is_licensed_by_me
       FROM tracks tr
       JOIN pricing_tiers pt ON tr.tier_id = pt.id
       WHERE tr.status = 'APPROVED' AND tr.rights_reviewed_at IS NOT NULL
         AND ($2 = '' OR tr.title ILIKE '%' || $2 || '%' OR tr.artist_name ILIKE '%' || $2 || '%')
         AND ($3 = '' OR tr.genre ILIKE '%' || $3 || '%')
         AND ($4 = '' OR pt.tier_code = UPPER($4))
       ORDER BY tr.created_at DESC`,
            [userId, search.trim(), genre.trim(), tierCode.trim()],
        );
        return result.rows;
    },

    async findById(trackId, userId = null) {
        await db.query("SELECT fn_sync_subscription_lifecycle()");
        const result = await db.query(
            `SELECT 
          tr.*, pt.tier_code, pt.tier_name,
          CASE WHEN EXISTS (
            SELECT 1 FROM subscriptions s
            WHERE s.track_id = tr.id AND s.user_id = $2 AND s.status = 'ACTIVE'
          ) THEN TRUE ELSE FALSE END AS is_licensed_by_me
       FROM tracks tr
       JOIN pricing_tiers pt ON tr.tier_id = pt.id
       WHERE tr.id = $1`,
            [trackId, userId],
        );
        return result.rows[0] || null;
    },

    async create({
        artistId,
        tierId,
        title,
        artistName,
        genre = "Acoustic / Lofi",
        durationSeconds = 0,
        previewStartSeconds = 30,
        previewDurationSeconds = 15,
        discountPercent = 0,
        rightsDeclaration = null,
        thumbnailUrl,
        thumbnailPublicId = null,
        audioR2Key,
        filePath,
    }) {
        const tier = await this.findPricingTierById(tierId);
        if (!tier) {
            throw new Error("Hạng giá (tier_id) không tồn tại");
        }

        const basePrice = Number(tier.base_price);
        const discount = Number(discountPercent || 0);
        const currentPrice = Number((basePrice * (100 - discount)) / 100).toFixed(2);

        return db.withTransaction(async client => {
        const result = await client.query(
            `INSERT INTO tracks (
        artist_id, tier_id, title, artist_name, genre,
        duration_seconds, preview_start_seconds, preview_duration_seconds,
        base_monthly_price, discount_percent, current_monthly_price,
        thumbnail_url, thumbnail_public_id, audio_r2_key, file_path, status
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, 'PENDING')
      RETURNING *`,
            [
                artistId,
                tierId,
                title.trim(),
                artistName.trim(),
                genre,
                durationSeconds,
                previewStartSeconds,
                previewDurationSeconds,
                basePrice,
                discount,
                currentPrice,
                thumbnailUrl || "https://res.cloudinary.com/demo/image/upload/v1/music-b2b/default-cover.jpg",
                thumbnailPublicId,
                audioR2Key,
                filePath,
            ],
        );
        if (rightsDeclaration) return require('../modules/rights/service').attach(client,result.rows[0],artistId,rightsDeclaration);
        return result.rows[0];
        });
    },

    async findByArtistId(artistId) {
        const result = await db.query(
            `SELECT tr.*, pt.tier_code, pt.tier_name
       FROM tracks tr
       JOIN pricing_tiers pt ON tr.tier_id = pt.id
       WHERE tr.artist_id = $1
       ORDER BY tr.created_at DESC`,
            [artistId],
        );
        return result.rows;
    },

    async updateMetadataByArtist(
        trackId,
        artistId,
        { title, genre, previewStartSeconds, previewDurationSeconds, thumbnailUrl, thumbnailPublicId },
    ) {
        const result = await db.query(
            `UPDATE tracks
       SET title = COALESCE($1, title),
           genre = COALESCE($2, genre),
           preview_start_seconds = COALESCE($3, preview_start_seconds),
           preview_duration_seconds = COALESCE($4, preview_duration_seconds),
           thumbnail_url = COALESCE($5, thumbnail_url),
           thumbnail_public_id = COALESCE($6, thumbnail_public_id),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $7 AND artist_id = $8
       RETURNING *`,
            [
                title,
                genre,
                previewStartSeconds,
                previewDurationSeconds,
                thumbnailUrl,
                thumbnailPublicId,
                trackId,
                artistId,
            ],
        );
        return result.rows[0] || null;
    },

    async updatePricingByArtist(trackId, artistId, { tierId, discountPercent }) {
        const currentTrackRes = await db.query("SELECT * FROM tracks WHERE id = $1 AND artist_id = $2", [
            trackId,
            artistId,
        ]);
        if (currentTrackRes.rowCount === 0) return null;

        const currentTrack = currentTrackRes.rows[0];
        const targetTierId = tierId || currentTrack.tier_id;
        const tier = await this.findPricingTierById(targetTierId);
        if (!tier) throw new Error("Hạng giá (tier_id) không hợp lệ");

        const basePrice = Number(tier.base_price);
        const discount =
            discountPercent !== undefined ? Number(discountPercent) : Number(currentTrack.discount_percent);
        const newCurrentPrice = Number((basePrice * (100 - discount)) / 100).toFixed(2);

        const result = await db.query(
            `UPDATE tracks
       SET tier_id = $1,
           base_monthly_price = $2,
           discount_percent = $3,
           current_monthly_price = $4,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $5 AND artist_id = $6
       RETURNING *`,
            [targetTierId, basePrice, discount, newCurrentPrice, trackId, artistId],
        );
        return result.rows[0];
    },

    async findAllForAdmin({ status = "", search = "" }) {
        const result = await db.query(
            `SELECT tr.*, pt.tier_code, pt.tier_name, u.email AS artist_email
       FROM tracks tr
       JOIN pricing_tiers pt ON tr.tier_id = pt.id
       JOIN users u ON tr.artist_id = u.id
       WHERE ($1 = '' OR tr.status = UPPER($1))
         AND ($2 = '' OR tr.title ILIKE '%' || $2 || '%' OR tr.artist_name ILIKE '%' || $2 || '%')
       ORDER BY tr.created_at DESC`,
            [status.trim(), search.trim()],
        );
        return result.rows;
    },

    async reviewTrackByAdmin(trackId, { status, rejectionReason = null, rightsConfirmed = false, reviewedBy }) {
        const {fail}=require('../modules/licensing/policy');
        const normalizedStatus = String(status).trim().toUpperCase();
        if(!['APPROVED','REJECTED'].includes(normalizedStatus))throw fail(400,'Trạng thái duyệt không hợp lệ.');
        if(normalizedStatus==='REJECTED' && (typeof rejectionReason!=='string'||rejectionReason.trim().length<1||rejectionReason.length>1000))throw fail(400,'Cần lý do từ chối (1–1000 ký tự).');
        return db.withTransaction(async client=>{
            const track=(await client.query('SELECT * FROM tracks WHERE id=$1 FOR UPDATE',[trackId])).rows[0];
            if(!track)throw fail(404,'Không tìm thấy bài.');
            if(normalizedStatus==='APPROVED')await require('../modules/rights/service').approve(client,track,reviewedBy,rightsConfirmed);
            return (await client.query(`UPDATE tracks SET status=$2,rejection_reason=$3,updated_at=NOW() WHERE id=$1 RETURNING *`,
              [trackId,normalizedStatus,normalizedStatus==='REJECTED'?rejectionReason.trim():null])).rows[0];
        });
    },
};

module.exports = TrackModel;
