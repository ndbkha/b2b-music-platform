const db = require('../../config/db');
const {
  fail,
  text
} = require('./policy');
// Scope rules are bound to these codes; new versions retain the same scope.
const CODES = new Set(['starter', 'business', 'enterprise', 'project']);
function values(body) {
  const name = text(body.name, 100),
    price = body.price,
    duration = body.duration_months,
    limit = body.track_limit,
    fee = body.platform_fee_bps;
  if (!CODES.has(String(body.code).split('-')[0]) || !/^[a-z]+(?:-[a-z0-9]+)*$/.test(body.code || '') || String(body.code).length > 40 || !name || !Number.isSafeInteger(price) || price <= 0 || price > 9999999999 || !Number.isInteger(duration) || duration < 1 || duration > 36 || limit !== null && (!Number.isInteger(limit) || limit < 1 || limit > 1000) || !Number.isInteger(fee) || fee < 0 || fee > 4000 || typeof body.active !== 'boolean' || typeof body.quote_required !== 'boolean' || body.code.split('-')[0] === 'project' && !body.quote_required) throw fail(400, 'Thông tin gói không hợp lệ. Giá dùng số nguyên VNĐ; phí tối đa 40%; Project cần báo giá riêng.');
  const region=body.region_tier??'tier_1',concurrent=body.max_concurrent_streams??1;
  if(!['tier_1','tier_2','tier_3'].includes(region)||!Number.isInteger(concurrent)||concurrent<1||concurrent>100)throw fail(400,'Khu vực hoặc số luồng đồng thời không hợp lệ.');
  return [body.code, name, price, duration, limit, body.quote_required, body.active, fee,region,concurrent];
}
async function create(body) {
  return (await db.query(`INSERT INTO subscription_plans(code,name,price,duration_months,track_limit,quote_required,active,platform_fee_bps,region_tier,max_concurrent_streams)
 VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`, values(body))).rows[0];
}
async function update(id, body) {
  const result = await db.query(`UPDATE subscription_plans SET name=$2,price=$3,duration_months=$4,track_limit=$5,quote_required=$6,active=$7,platform_fee_bps=$8,region_tier=$9,max_concurrent_streams=$10
 WHERE id=$11 AND code=$1 RETURNING *`, [...values(body), id]);
  if (!result.rowCount) throw fail(404, 'Không tìm thấy gói hoặc mã phạm vi không khớp.');
  return result.rows[0];
}
async function remove(id) {
  // Referenced plans are archived; order and price snapshots remain auditable.
  const result = await db.query('UPDATE subscription_plans SET active=FALSE WHERE id=$1 RETURNING *', [id]);
  if (!result.rowCount) throw fail(404, 'Không tìm thấy gói.');
  return result.rows[0];
}
module.exports = {
  values,
  create,
  update,
  remove
};
