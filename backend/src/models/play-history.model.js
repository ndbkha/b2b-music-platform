const db = require("../config/db");
const SubscriptionModel = require("./subscription.model");

const PlayHistoryModel = {
    async recordPlay({ userId, trackId, listenedSeconds = 30 }) {
        if (Number(listenedSeconds) < 30) {
            throw new Error("Thời lượng nghe phải đạt tối thiểu 30 giây mới được tính là hợp lệ");
        }

        if (userId) {
            const spamCheck = await db.query(
                `SELECT id FROM play_histories
         WHERE user_id = $1 AND track_id = $2
           AND played_at > CURRENT_TIMESTAMP - INTERVAL '30 seconds'
         LIMIT 1`,
                [userId, trackId],
            );
            if (spamCheck.rowCount > 0) {
                return { isSpam: true };
            }
        }

        const activeSub = userId ? await SubscriptionModel.findActiveSubscription(userId, trackId) : null;

        return db.withTransaction(async (client) => {
            const insertPlay = await client.query(
                `INSERT INTO play_histories (track_id, user_id, subscription_id, listened_seconds, played_month)
         VALUES ($1, $2, $3, $4, TO_CHAR(CURRENT_TIMESTAMP, 'YYYY-MM'))
         RETURNING *`,
                [trackId, userId, activeSub ? activeSub.id : null, listenedSeconds],
            );

            const updateTrack = await client.query(
                `UPDATE tracks
         SET total_plays = total_plays + 1, updated_at = CURRENT_TIMESTAMP
         WHERE id = $1
         RETURNING total_plays`,
                [trackId],
            );

            return {
                isSpam: false,
                play: insertPlay.rows[0],
                new_total_plays: updateTrack.rows[0]?.total_plays || 0,
            };
        });
    },

    async getArtistDashboard(artistId) {
        const summaryRes = await db.query(
            `SELECT 
          COUNT(id)::INT AS total_tracks,
          COALESCE(SUM(total_plays), 0)::INT AS total_plays_all_time
       FROM tracks
       WHERE artist_id = $1`,
            [artistId],
        );

        const monthlyChartRes = await db.query(
            `SELECT 
          months.billing_month,
          COALESCE(rev.gross_revenue, 0)::NUMERIC(12, 2) AS gross_revenue_100,
          COALESCE(rev.artist_revenue_70, 0)::NUMERIC(12, 2) AS artist_revenue_70,
          COALESCE(rev.platform_fee_30, 0)::NUMERIC(12, 2) AS platform_fee_30,
          COALESCE(plays.monthly_plays, 0)::INT AS total_plays
       FROM (
          SELECT DISTINCT billing_month FROM transactions WHERE artist_id = $1
          UNION
          SELECT DISTINCT ph.played_month AS billing_month
          FROM play_histories ph
          JOIN tracks tr ON ph.track_id = tr.id
          WHERE tr.artist_id = $1
       ) months
       LEFT JOIN (
          SELECT 
              billing_month,
              SUM(amount) AS gross_revenue,
              SUM(artist_revenue) AS artist_revenue_70,
              SUM(platform_fee) AS platform_fee_30
          FROM transactions
          WHERE artist_id = $1 AND status = 'SUCCESS'
          GROUP BY billing_month
       ) rev ON months.billing_month = rev.billing_month
       LEFT JOIN (
          SELECT 
              ph.played_month,
              COUNT(ph.id) AS monthly_plays
          FROM play_histories ph
          JOIN tracks tr ON ph.track_id = tr.id
          WHERE tr.artist_id = $1
          GROUP BY ph.played_month
       ) plays ON months.billing_month = plays.played_month
       ORDER BY months.billing_month ASC`,
            [artistId],
        );

        const currentMonth = new Date().toISOString().slice(0, 7);
        const currentMonthRow = monthlyChartRes.rows.find((r) => r.billing_month === currentMonth);

        return {
            artist_id: artistId,
            summary: {
                total_tracks: summaryRes.rows[0].total_tracks,
                total_plays_all_time: summaryRes.rows[0].total_plays_all_time,
                current_month: currentMonth,
                current_month_artist_revenue_70: currentMonthRow ? Number(currentMonthRow.artist_revenue_70) : 0,
            },
            monthly_chart: monthlyChartRes.rows,
        };
    },

    async getAdminOverview() {
        const revenueRes = await db.query(
            `SELECT 
          COALESCE(SUM(amount), 0)::NUMERIC(12, 2) AS total_gross_revenue,
          COALESCE(SUM(artist_revenue), 0)::NUMERIC(12, 2) AS total_artist_revenue_70,
          COALESCE(SUM(platform_fee), 0)::NUMERIC(12, 2) AS total_platform_fee_30
       FROM transactions
       WHERE status = 'SUCCESS'`,
        );

        const countsRes = await db.query(
            `SELECT
          (SELECT COUNT(*)::INT FROM users WHERE role = 'BUSINESS') AS total_businesses,
          (SELECT COUNT(*)::INT FROM users WHERE role = 'ARTIST') AS total_artists,
          (SELECT COUNT(*)::INT FROM tracks WHERE status = 'PENDING') AS pending_tracks_count,
          (SELECT COUNT(*)::INT FROM tracks WHERE status = 'APPROVED') AS approved_tracks_count,
          (SELECT COUNT(*)::INT FROM subscriptions WHERE status = 'ACTIVE') AS active_subscriptions_count`,
        );

        return {
            ...revenueRes.rows[0],
            ...countsRes.rows[0],
        };
    },
};

module.exports = PlayHistoryModel;
