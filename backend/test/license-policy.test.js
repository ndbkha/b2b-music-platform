const { test } = require('node:test');
const assert = require('node:assert/strict');
const { orderIntent, allocate, feeCapBps } = require('../src/modules/licensing/policy');
const plan = { id: 1, code: 'starter', name: 'Starter', price: 1500000, duration_months: 12, track_limit: 10, active: true };
const body = { sub_id: 1, business_name: 'Quán thử', tax_code: '0312345678', business_address: '125 Đồng Khởi', area_m2: 49,
  track_ids: Array.from({ length: 10 }, (_, i) => i + 1), accepted_terms: true };

test('price is calculated from the database plan, never the client amount', () => {
  const intent = orderIntent({ ...body, amount: 1, price: 1 }, plan);
  assert.equal(intent.amount, 1500000);
  assert.equal(intent.duration_months, 12);
  assert.equal(intent.track_ids.length, 10);
});
test('area boundaries, legal details and distinct selected songs are enforced', () => {
  assert.throws(() => orderIntent({ ...body, area_m2: 50 }, plan), { status: 400 });
  const business = { ...plan, code: 'business', price: 4200000 };
  assert.equal(orderIntent({ ...body, area_m2: 50 }, business).amount, 4200000);
  assert.equal(orderIntent({ ...body, area_m2: 150 }, business).amount, 4200000);
  assert.throws(() => orderIntent({ ...body, area_m2: 151 }, business));
  for (const change of [{ tax_code: '' }, { accepted_terms: false }, { track_ids: [1, 1] }, { track_ids: [1] }]) {
    assert.throws(() => orderIntent({ ...body, ...change }, plan), { status: 400 });
  }
});
test('enterprise is priced per site and project requires an approved quote', () => {
  const enterprise = { ...plan, code: 'enterprise', price: 7200000 };
  const locations = [{ address: 'Cơ sở 1', area_m2: 160 }, { address: 'Cơ sở 2', area_m2: 40 }];
  assert.equal(orderIntent({ ...body, area_m2: 160, locations }, enterprise).amount, 14400000);
  assert.throws(() => orderIntent(body, { ...plan, quote_required: true }), { status: 409 });
});
test('integer allocation preserves every VND, including tie remainders', () => {
  assert.deepEqual(allocate(100, [1, 1, 1]), [34, 33, 33]);
  assert.deepEqual(allocate(7, [3, 1]), [5, 2]);
  assert.equal(allocate(98765, [34, 33, 33]).reduce((a, b) => a + b), 98765);
});
test('management caps follow the configured organisation anniversary', () => {
  assert.equal(feeCapBps('2020-06-01', new Date('2025-05-31')), 4000);
  assert.equal(feeCapBps('2020-06-01', new Date('2025-06-01')), 3000);
  assert.equal(feeCapBps('2020-06-01', new Date('2030-06-01')), 2500);
});

const { periodBounds } = require('../src/modules/licensing/royalties');
test('settlement month boundaries use Vietnam calendar even in February', () => {
 const bounds=periodBounds('2024-02');
 assert.equal(bounds.start.toISOString(),'2024-01-31T17:00:00.000Z');
 assert.equal(bounds.end.toISOString(),'2024-02-29T17:00:00.000Z');
 assert.throws(()=>periodBounds('2024-13'),{status:400});
});
