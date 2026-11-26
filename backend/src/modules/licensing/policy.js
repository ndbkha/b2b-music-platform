const fail = (status, message) => Object.assign(new Error(message), {
  status
});
const TERMS_VERSION = '2026-11-25';
const text = (value, max = 255) => typeof value === 'string' && value.trim().length <= max && !value.includes('\0') ? value.trim() : '';
function orderIntent(body, plan) {
  if (!plan?.active) throw fail(400, 'Gói không còn được bán.');
  if (plan.quote_required) throw fail(409, 'Gói Project cần báo giá và xác nhận phạm vi riêng.');
  const business_name = text(body.business_name),
    business_address = text(body.business_address, 1000);
  const tax_code = text(body.tax_code, 20).replace('-', '');
  if (!business_name || !business_address || !/^\d{10}(\d{3})?$/.test(tax_code)) throw fail(400, 'Nhập tên cơ sở, địa chỉ và MST 10 hoặc 13 chữ số.');
  if (body.accepted_terms !== true || body.terms_version && body.terms_version !== TERMS_VERSION) throw fail(400, 'Vui lòng chấp thuận phiên bản điều khoản hiện hành.');
  const inputSites = body.locations ?? [{
    address: business_address,
    area_m2: body.area_m2
  }];
  if (!Array.isArray(inputSites) || !inputSites.length || inputSites.length > 100) throw fail(400, 'Danh sách cơ sở không hợp lệ.');
  const locations = inputSites.map(site => {
    const address = text(site?.address, 1000),
      area_m2 = Number(site?.area_m2);
    if (!address || !Number.isFinite(area_m2) || area_m2 <= 0 || area_m2 > 100000) throw fail(400, 'Diện tích mỗi cơ sở phải lớn hơn 0 và không vượt 100.000 m².');
    return {
      address,
      area_m2
    };
  });
  const scope = plan.code.split('-')[0];
  const area_m2 = Math.max(...locations.map(site => site.area_m2));
  if (locations.length > 1 && scope !== 'enterprise' || scope === 'starter' && area_m2 >= 50 || scope === 'business' && (area_m2 < 50 || area_m2 > 150) || scope === 'enterprise' && locations.length === 1 && area_m2 <= 150) throw fail(400, 'Gói không phù hợp diện tích hoặc số cơ sở.');
  const track_ids = body.track_ids ?? [];
  if (!Array.isArray(track_ids) || !track_ids.every(id => Number.isInteger(id) && id > 0 && id <= 2147483647) || new Set(track_ids).size !== track_ids.length || plan.track_limit !== null && track_ids.length !== Number(plan.track_limit)) throw fail(400, `Chọn đúng ${plan.track_limit} bài khác nhau trong gói.`);
  if (track_ids.length > 1000) throw fail(400, 'Danh sách bài quá lớn.');
  const amount = Number(plan.price) * locations.length;
  if (!Number.isSafeInteger(amount) || amount <= 0 || amount > 9999999999) throw fail(400, 'Giá gói không hợp lệ.');
  const renewal_of = body.renewal_of == null ? null : Number(body.renewal_of);
  if (renewal_of !== null && (!Number.isSafeInteger(renewal_of) || renewal_of <= 0)) throw fail(400, 'Đơn gia hạn không hợp lệ.');
  return {
    sub_id: plan.id,
    business_name,
    business_address,
    tax_code,
    area_m2,
    locations,
    track_ids: [...track_ids].sort((a, b) => a - b),
    amount,
    duration_months: Number(plan.duration_months),
    terms_version: TERMS_VERSION,
    renewal_of
  };
}
function feeCapBps(foundedAt, now = new Date()) {
  if (!foundedAt) return 4000;
  const date = new Date(foundedAt);
  if (!Number.isFinite(date.getTime())) throw fail(500, 'Ngày thành lập để tính phí quản lý không hợp lệ.');
  let years = now.getUTCFullYear() - date.getUTCFullYear();
  if (now.getUTCMonth() < date.getUTCMonth() || now.getUTCMonth() === date.getUTCMonth() && now.getUTCDate() < date.getUTCDate()) years--;
  return years < 5 ? 4000 : years < 10 ? 3000 : 2500;
}
function allocate(total, weights) {
  if (!Number.isSafeInteger(total) || total < 0 || !weights.every(w => Number.isSafeInteger(w) && w >= 0)) throw fail(400, 'Số tiền hoặc tỷ trọng không hợp lệ.');
  const sum = weights.reduce((a, b) => a + BigInt(b), 0n);
  if (sum === 0n) return weights.map(() => 0);
  const rows = weights.map((w, index) => ({
    index,
    amount: Number(BigInt(total) * BigInt(w) / sum),
    remainder: BigInt(total) * BigInt(w) % sum
  }));
  let left = total - rows.reduce((a, b) => a + b.amount, 0);
  for (const row of [...rows].sort((a, b) => a.remainder === b.remainder ? a.index - b.index : a.remainder > b.remainder ? -1 : 1)) {
    if (left-- <= 0) break;
    row.amount++;
  }
  return rows.map(row => row.amount);
}
module.exports = {
  fail,
  text,
  TERMS_VERSION,
  orderIntent,
  feeCapBps,
  allocate
};
