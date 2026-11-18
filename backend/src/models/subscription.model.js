const crypto = require("node:crypto");
const db = require("../config/db");
const CartModel = require("./cart.model");

const SubscriptionModel = {
    async syncLifecycle() {
        await db.query("SELECT fn_sync_subscription_lifecycle()");
    },

    async findActiveSubscription(userId, trackId) {
        if (!userId) return null;
        await this.syncLifecycle();
        const result = await db.query(
            `SELECT * FROM subscriptions
       WHERE user_id = $1 AND track_id = $2 AND status = 'ACTIVE'
         AND start_date <= CURRENT_TIMESTAMP AND end_date > CURRENT_TIMESTAMP
       ORDER BY end_date DESC LIMIT 1`,
            [userId, trackId],
        );
        return result.rows[0] || null;
    },

    async checkoutCart(user, { paymentMethod = "MOCK_PAYMENT" } = {}) {
        const isInstantActivation = paymentMethod === "MOCK_PAYMENT";
        const businessName = user.business_name || user.full_name || user.email;

        return db.withTransaction(async (client) => {
            const lockedRows = await CartModel.lockCartItems(user.id, client);
            const cart = await CartModel.getCartByUserId(user.id, client);

            if (lockedRows === 0 || cart.items.length === 0) {
                const err = new Error("Giỏ hàng đang trống, không thể thanh toán");
                err.statusCode = 400;
                throw err;
            }

            const createdOrders = [];

            for (const item of cart.items) {
                const totalMonths = Number(item.months);
                const lockedPrice = Number(item.current_monthly_price);
                const totalBillAmount = Number((lockedPrice * totalMonths).toFixed(2));

                const artistMonthlyRevenue = Number((lockedPrice * 0.7).toFixed(2));
                const platformMonthlyFee = Number((lockedPrice - artistMonthlyRevenue).toFixed(2));

                const uniqueSuffix = crypto.randomBytes(3).toString("hex").toUpperCase();
                const yearMonthTag = new Date().toISOString().slice(0, 7).replace("-", "");
                const orderBatchCode = `ORD-${yearMonthTag}-${uniqueSuffix}`;
                const certificateCode = `CERT-${yearMonthTag}-${uniqueSuffix}`;

                let firstSubscriptionId = null;
                let validFrom = null;
                let validUntil = null;

                for (let m = 1; m <= totalMonths; m++) {
                    const cycleStatus = isInstantActivation && m === 1 ? "ACTIVE" : "PENDING";
                    const txStatus = isInstantActivation ? "SUCCESS" : "PENDING";
                    const packageName = `Gói Bản Quyền ${String(totalMonths).padStart(2, "0")} Tháng (Kỳ ${m}/${totalMonths}) - Bản nhạc: ${item.title}`;

                    const subRes = await client.query(
                        `INSERT INTO subscriptions (
              order_batch_code, user_id, track_id, package_name,
              month_cycle, total_months, locked_price, status, auto_activate,
              start_date, end_date
            )
            VALUES (
              $1, $2, $3, $4, $5, $6, $7, $8, $9,
              CURRENT_TIMESTAMP + (($5 - 1) * INTERVAL '30 days'),
              CURRENT_TIMESTAMP + ($5 * INTERVAL '30 days')
            )
            RETURNING *, TO_CHAR(start_date, 'YYYY-MM') AS cycle_billing_month`,
                        [
                            orderBatchCode,
                            user.id,
                            item.track_id,
                            packageName,
                            m,
                            totalMonths,
                            lockedPrice,
                            cycleStatus,
                            isInstantActivation,
                        ],
                    );

                    const subRow = subRes.rows[0];
                    if (m === 1) {
                        firstSubscriptionId = subRow.id;
                        validFrom = subRow.start_date;
                    }
                    if (m === totalMonths) {
                        validUntil = subRow.end_date;
                    }

                    await client.query(
                        `INSERT INTO transactions (
              order_batch_code, subscription_id, user_id, track_id, artist_id,
              amount, artist_revenue, platform_fee, payment_method, status, billing_month
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
                        [
                            orderBatchCode,
                            subRow.id,
                            user.id,
                            item.track_id,
                            item.artist_id,
                            lockedPrice,
                            artistMonthlyRevenue,
                            platformMonthlyFee,
                            paymentMethod,
                            txStatus,
                            subRow.cycle_billing_month,
                        ],
                    );
                }

                const certPackageTitle = `Gói Bản Quyền ${String(totalMonths).padStart(2, "0")} Tháng - Bản nhạc: ${item.title}`;
                const defaultPdfPath = `/downloads/certificates/${certificateCode}.pdf`;

                const certRes = await client.query(
                    `INSERT INTO certificates (
            certificate_code, order_batch_code, subscription_id, user_id, track_id,
            business_name, package_name, total_months, total_amount,
            valid_from, valid_until, pdf_file_path
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
          RETURNING *`,
                    [
                        certificateCode,
                        orderBatchCode,
                        firstSubscriptionId,
                        user.id,
                        item.track_id,
                        businessName,
                        certPackageTitle,
                        totalMonths,
                        totalBillAmount,
                        validFrom,
                        validUntil,
                        defaultPdfPath,
                    ],
                );

                const certificate = certRes.rows[0];
                certificate.total_months = Number(certificate.total_months);
                certificate.total_amount = Number(certificate.total_amount);

                createdOrders.push({
                    order_batch_code: orderBatchCode,
                    track_id: item.track_id,
                    track_title: item.title,
                    total_months: totalMonths,
                    locked_monthly_price: lockedPrice,
                    total_bill_amount: totalBillAmount,
                    certificate,
                });
            }

            await client.query("DELETE FROM cart_items WHERE user_id = $1", [user.id]);

            return createdOrders;
        });
    },

    async findLicensesByUserId(userId) {
        await this.syncLifecycle();
        const result = await db.query(
            `SELECT 
          c.certificate_code,
          c.order_batch_code,
          c.business_name,
          c.package_name,
          c.total_months,
          c.total_amount,
          c.valid_from,
          c.valid_until,
          c.pdf_file_path,
          c.issued_at,
          tr.id AS track_id,
          tr.title AS track_title,
          tr.artist_name,
          tr.thumbnail_url,
          tr.duration_seconds,
          c.revoked_at,
          c.revoked_reason,
          CASE WHEN c.revoked_at IS NOT NULL THEN 'REVOKED' ELSE COALESCE(
            (SELECT s.status FROM subscriptions s
             WHERE s.order_batch_code = c.order_batch_code AND s.status = 'ACTIVE' LIMIT 1),
            (SELECT s.status FROM subscriptions s
             WHERE s.order_batch_code = c.order_batch_code ORDER BY s.month_cycle ASC LIMIT 1)
          ) END AS current_status
       FROM certificates c
       JOIN tracks tr ON c.track_id = tr.id
       WHERE c.user_id = $1
       ORDER BY c.issued_at DESC, c.id DESC`,
            [userId],
        );
        return result.rows.map((row) => ({
            ...row,
            total_months: Number(row.total_months),
            total_amount: Number(row.total_amount),
        }));
    },

    async findPaymentHistoryByUserId(userId) {
        const result = await db.query(
            `SELECT 
          t.order_batch_code,
          t.track_id,
          tr.title AS track_title,
          tr.artist_name,
          tr.thumbnail_url,
          COUNT(t.id)::INT AS total_months,
          MIN(t.amount)::NUMERIC(12, 2) AS locked_monthly_price,
          SUM(t.amount)::NUMERIC(12, 2) AS total_amount_paid,
          MAX(t.payment_method) AS payment_method,
          MAX(t.status) AS payment_status,
          MIN(t.created_at) AS paid_at
       FROM transactions t
       JOIN tracks tr ON t.track_id = tr.id
       WHERE t.user_id = $1
       GROUP BY t.order_batch_code, t.track_id, tr.title, tr.artist_name, tr.thumbnail_url
       ORDER BY MIN(t.created_at) DESC`,
            [userId],
        );
        return result.rows.map((row) => ({
            ...row,
            total_months: Number(row.total_months),
            locked_monthly_price: Number(row.locked_monthly_price),
            total_amount_paid: Number(row.total_amount_paid),
        }));
    },

    async findAllLicensesForAdmin() {
        await this.syncLifecycle();
        const result = await db.query(
            `SELECT 
          s.order_batch_code,
          s.user_id,
          u.email AS business_email,
          COALESCE(u.business_name, u.full_name) AS business_name,
          s.track_id,
          tr.title AS track_title,
          tr.artist_name,
          s.total_months,
          s.locked_price,
          (s.locked_price * s.total_months)::NUMERIC(12, 2) AS total_bill_amount,
          MIN(s.start_date) AS valid_from,
          MAX(s.end_date) AS valid_until,
          BOOL_OR(s.status = 'ACTIVE') AS has_active_cycle,
          c.certificate_code,
          c.pdf_file_path
       FROM subscriptions s
       JOIN users u ON s.user_id = u.id
       JOIN tracks tr ON s.track_id = tr.id
       LEFT JOIN certificates c ON s.order_batch_code = c.order_batch_code
       GROUP BY s.order_batch_code, s.user_id, u.email, u.business_name, u.full_name,
                s.track_id, tr.title, tr.artist_name, s.total_months, s.locked_price,
                c.certificate_code, c.pdf_file_path
       ORDER BY MIN(s.created_at) DESC`,
        );
        return result.rows;
    },

    async activateOrderBatchByAdmin(orderBatchCode) {
        return db.withTransaction(async (client) => {
            const subRes = await client.query(
                `UPDATE subscriptions
         SET status = CASE WHEN month_cycle = 1 THEN 'ACTIVE' ELSE 'PENDING' END,
             auto_activate = TRUE,
             updated_at = CURRENT_TIMESTAMP
         WHERE order_batch_code = $1
         RETURNING *`,
                [orderBatchCode],
            );
            if (subRes.rowCount === 0) return null;

            await client.query(
                `UPDATE transactions
         SET status = 'SUCCESS'
         WHERE order_batch_code = $1`,
                [orderBatchCode],
            );

            return subRes.rows;
        });
    },
};

module.exports = SubscriptionModel;
