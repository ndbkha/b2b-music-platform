const crypto = require('node:crypto');
const db = require('../../config/db');
const {
  orderIntent,
  feeCapBps,
  fail
} = require('./policy');
const {
  verificationUrlFor
} = require('../certificates/certificate-verify');
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const code = prefix => `${prefix}-${new Date().toISOString().slice(0, 7).replace('-', '')}-${crypto.randomBytes(8).toString('hex').toUpperCase()}`;
const publicOrder = row => {
  if (!row) return null;
  const {
    intent_hash,
    idempotency_key,
    ...safe
  } = row;
  return {
    ...safe,
    status: row.status === 'ACTIVE' && new Date(row.end_date) <= new Date() ? 'EXPIRED' : row.status === 'ACTIVE' && new Date(row.start_date) > new Date() ? 'PENDING' : row.status,
    verify_url: row.certificate_code ? verificationUrlFor(row.certificate_code) : null
  };
};
async function create(userId, body) {
  if (!Number.isInteger(body.sub_id) || body.sub_id <= 0 || body.sub_id > 2147483647) throw fail(400, 'Mã gói không hợp lệ.');
  if (!UUID.test(body.idempotency_key || '')) throw fail(400, 'Thiếu mã yêu cầu thanh toán hợp lệ.');
  return db.withTransaction(async client => {
    // Serializes retries before plan validation, including retries after a price change.
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`order:${userId}:${body.idempotency_key}`]);
    const hash = crypto.createHash('sha256').update(JSON.stringify({
      sub_id: body.sub_id,
      business_name: body.business_name,
      tax_code: body.tax_code,
      business_address: body.business_address,
      area_m2: body.area_m2,
      locations: body.locations,
      track_ids: Array.isArray(body.track_ids) ? [...body.track_ids].sort((a, b) => a - b) : body.track_ids,
      accepted_terms: body.accepted_terms,
      terms_version: body.terms_version,
      renewal_of: body.renewal_of
    })).digest('hex');
    const existing = (await client.query('SELECT * FROM license_orders WHERE user_id=$1 AND idempotency_key=$2', [userId, body.idempotency_key])).rows[0];
    if (existing) {
      if (existing.intent_hash !== hash) throw fail(409, 'Mã yêu cầu đã được dùng cho nội dung khác.');
      return publicOrder(existing);
    }
    const plan = (await client.query('SELECT * FROM subscription_plans WHERE id=$1 FOR SHARE', [Number(body.sub_id) || 0])).rows[0];
    const intent = orderIntent(body, plan);
    if (intent.renewal_of) {
      const previous = (await client.query('SELECT * FROM license_orders WHERE id=$1 AND user_id=$2', [intent.renewal_of, userId])).rows[0];
      if (!previous?.paid_at || previous.status === 'REVOKED') throw fail(400, 'Không thể gia hạn đơn này.');
    }
    const tracks = (await client.query("SELECT id,title,artist_name FROM tracks WHERE id=ANY($1::int[]) AND status='APPROVED' AND rights_reviewed_at IS NOT NULL FOR SHARE", [intent.track_ids])).rows;
    if (tracks.length !== intent.track_ids.length) throw fail(400, 'Chỉ được chọn bài đã duyệt, còn trong thư viện.');
    const feeBps = Math.min(Number(plan.platform_fee_bps), feeCapBps(process.env.LICENSING_FOUNDED_AT));
    const platformFee = Math.floor(intent.amount * feeBps / 10000);
    const order = (await client.query(`INSERT INTO license_orders(order_code,user_id,sub_id,plan_name,price,duration_months,
            business_name,tax_code,business_address,area_m2,locations,track_limit,terms_version,intent_hash,idempotency_key,
            platform_fee,royalty_pool,renewal_of,platform_fee_rate,region_tier,max_concurrent_streams) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21) RETURNING *`, [code('ORD'), userId, plan.id, plan.name, intent.amount, intent.duration_months, intent.business_name, intent.tax_code, intent.business_address, intent.area_m2, JSON.stringify(intent.locations), plan.track_limit, intent.terms_version, hash, body.idempotency_key, platformFee, intent.amount - platformFee, intent.renewal_of,feeBps/10000,plan.region_tier||'tier_1',Number(plan.max_concurrent_streams||1)*intent.locations.length])).rows[0];
    for (const track of tracks) await client.query('INSERT INTO license_order_tracks(license_order_id,track_id,title,artist_name) VALUES($1,$2,$3,$4)', [order.id, track.id, track.title, track.artist_name]);
    await client.query(`INSERT INTO transactions(order_batch_code,user_id,amount,artist_revenue,platform_fee,payment_method,status,billing_month,license_order_id,platform_fee_rate)
            VALUES($1,$2,$3,$4,$5,'MOCK_TRANSFER','PENDING',to_char(NOW(),'YYYY-MM'),$6,$7)`, [order.order_code, userId, order.price, order.royalty_pool, order.platform_fee, order.id,feeBps/10000]);
    return publicOrder(order);
  });
}
async function activate(orderId, user, {
  mock = false
} = {}) {
  if (!Number.isSafeInteger(orderId) || orderId <= 0 || orderId > 2147483647) throw fail(400, 'Mã đơn không hợp lệ.');
  if (mock && (process.env.NODE_ENV === 'production' || process.env.ENABLE_MOCK_PAYMENTS !== 'true')) throw fail(403, 'Thanh toán mô phỏng chưa được bật. Liên hệ quản trị viên để xác nhận giao dịch.');
  const order = await db.withTransaction(async client => {
    // One renewal at a time per customer prevents overlapping renewal periods.
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`activate:${user.id}`]);
    const row = (await client.query('SELECT * FROM license_orders WHERE id=$1 FOR UPDATE', [orderId])).rows[0];
    if (!row || user.role !== 'ADMIN' && Number(row.user_id) !== Number(user.id)) throw fail(404, 'Không tìm thấy đơn hàng.');
    if (row.status === 'REVOKED') throw fail(409, 'Đơn đã thu hồi.');
    if (!row.paid_at) {
      let start = new Date();
      if (row.renewal_of) {
        await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`renew:${row.renewal_of}`]);
        const previous = (await client.query('SELECT * FROM license_orders WHERE id=$1 AND user_id=$2 FOR UPDATE', [row.renewal_of, row.user_id])).rows[0];
        if (!previous?.paid_at || previous.status === 'REVOKED') throw fail(409, 'Đơn gốc không còn được gia hạn.');
        const last = (await client.query("SELECT MAX(end_date) AS expiry FROM license_orders WHERE (id=$1 OR renewal_of=$1) AND paid_at IS NOT NULL AND status <> 'REVOKED'", [row.renewal_of])).rows[0];
        if (last.expiry && new Date(last.expiry) > start) start = new Date(last.expiry);
      }
      const updated = (await client.query(`UPDATE license_orders SET status='ACTIVE',paid_at=NOW(),start_date=$2,
                end_date=$2::timestamptz + make_interval(months => duration_months) WHERE id=$1 RETURNING *`, [orderId, start])).rows[0];
      const certCode = code('CERT');
      const pdfUrl = `/api/certificates/download/${certCode}`;
      await client.query(`INSERT INTO certificates(certificate_code,order_batch_code,user_id,business_name,package_name,
                total_months,total_amount,valid_from,valid_until,license_order_id,pdf_file_path) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`, [certCode, row.order_code, row.user_id, row.business_name, row.plan_name, row.duration_months, row.price, updated.start_date, updated.end_date, orderId, pdfUrl]);
      await client.query("UPDATE transactions SET status='SUCCESS',pdf_url=$2,payment_method=$3,billing_month=to_char(NOW(),'YYYY-MM') WHERE license_order_id=$1", [orderId, pdfUrl, mock ? 'MOCK_TRANSFER' : 'MANUAL_TRANSFER']);
      await client.query('UPDATE license_orders SET pdf_url=$2 WHERE id=$1', [orderId, pdfUrl]);
    }
    return (await client.query('SELECT o.*,c.certificate_code FROM license_orders o LEFT JOIN certificates c ON c.license_order_id=o.id WHERE o.id=$1', [orderId])).rows[0];
  });
  // Payment stays committed if rendering fails. Retrying safely regenerates the same PDF.
  const Certificate = require('../../models/certificate.model');
  const {
    ensureCertificatePdf
  } = require('../certificates/certificate-pdf');
  await ensureCertificatePdf(await Certificate.findByCertificateCode(order.certificate_code));
  return publicOrder(order);
}
async function list(user) {
  await db.query("UPDATE license_orders SET status='EXPIRED' WHERE status='ACTIVE' AND end_date<=NOW()");
  return (await db.query(`SELECT o.*,p.code AS plan_code,c.certificate_code,
        COALESCE((SELECT json_agg(json_build_object('id',t.track_id,'title',t.title,'artist_name',t.artist_name) ORDER BY t.track_id)
        FROM license_order_tracks t WHERE t.license_order_id=o.id),'[]') AS tracks
        FROM license_orders o JOIN subscription_plans p ON p.id=o.sub_id LEFT JOIN certificates c ON c.license_order_id=o.id
        WHERE ($1::boolean OR o.user_id=$2) ORDER BY o.created_at DESC LIMIT 500`, [user.role === 'ADMIN', user.id])).rows.map(publicOrder);
}
async function hasAccess(userId, trackId) {
  return (await db.query(`SELECT o.id FROM license_orders o WHERE o.user_id=$1 AND o.status='ACTIVE'
        AND o.start_date<=NOW() AND o.end_date>NOW() AND (o.track_limit IS NULL OR EXISTS
        (SELECT 1 FROM license_order_tracks t WHERE t.license_order_id=o.id AND t.track_id=$2)) LIMIT 1`, [userId, trackId])).rowCount > 0;
}
module.exports = {
  create,
  activate,
  list,
  hasAccess,
  publicOrder
};
