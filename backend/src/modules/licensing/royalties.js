const db = require('../../config/db');
const {
  fail,
  allocate
} = require('./policy');
function periodBounds(month) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month || '')) throw fail(400, 'Kỳ phải có dạng YYYY-MM.');
  const start = new Date(`${month}-01T00:00:00+07:00`);
  const [year, monthNumber] = month.split('-').map(Number);
  const end = new Date(Date.UTC(year, monthNumber, 1) - 7 * 60 * 60 * 1000);
  if (!Number.isFinite(start.getTime()) || end > new Date()) throw fail(400, 'Chỉ đối soát tháng đã kết thúc.');
  return {
    start,
    end
  };
}
async function splits(songId, input, actorId) {
  if (!Number.isSafeInteger(songId)||songId<=0||songId>2147483647)throw fail(400,'Mã bài không hợp lệ.');
  input=require('../rights/policy').validateSplits(input);
  if(!Number.isInteger(actorId))throw fail(400,'Thiếu người ghi nhận cập nhật tỷ lệ.');
  return db.withTransaction(async client => {
    const track = (await client.query('SELECT id,auth_doc_id,rights_reviewed_at FROM tracks WHERE id=$1 FOR UPDATE', [songId])).rows[0];
    if (!track) throw fail(404, 'Không tìm thấy bài.');
    if(!track.rights_reviewed_at)throw fail(409,'Cần duyệt hồ sơ quyền trước khi sửa tỷ lệ phân bổ.');
    const users = (await client.query("SELECT id FROM users WHERE id=ANY($1::int[]) AND role='ARTIST' AND is_active=TRUE", [[...new Set(input.map(s => s.user_id))]])).rows;
    if (users.length !== new Set(input.map(s=>s.user_id)).size) throw fail(400, 'Người nhận phải là tài khoản nghệ sĩ đang hoạt động.');
    await client.query('DELETE FROM royalty_splits WHERE song_id=$1', [songId]);
    for (const s of input) await client.query('INSERT INTO royalty_splits(song_id,user_id,share_bps,right_type) VALUES($1,$2,$3,$4)', [songId, s.user_id, s.share_bps,s.right_type]);
    await client.query('UPDATE tracks SET rights_splits=$2 WHERE id=$1',[songId,JSON.stringify(input)]);
    await client.query("INSERT INTO rights_review_events(track_id,actor_id,action,auth_doc_id,declaration) VALUES($1,$2,'SPLITS_UPDATED',$3,$4)",[songId,actorId,track.auth_doc_id,JSON.stringify(input)]);
    return input;
  });
}
async function settle(userId, body) {
  const {
      start,
      end
    } = periodBounds(body.period_month),
    tax = body.tax_bps;
  if (!Number.isInteger(tax) || tax < 0 || tax > 10000 || body.tax_policy_confirmed !== true) throw fail(400, 'Cần xác nhận chính sách thuế và tỷ lệ khấu trừ 0–10000 điểm cơ bản.');
  return db.withTransaction(async client => {
    // Also blocks play inserts and split updates until the snapshot commits.
    await client.query('LOCK TABLE license_orders,play_logs,royalty_splits IN SHARE MODE');
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`settle:${body.period_month}`]);
    const existing = (await client.query('SELECT * FROM royalty_periods WHERE period_month=$1', [body.period_month])).rows[0];
    if (existing) {
      if (existing.tax_bps !== tax) throw fail(409, 'Kỳ đã chốt với tỷ lệ thuế khác.');
      return existing;
    }
    const collected = (await client.query(`SELECT COALESCE(SUM(price),0)::text AS total, COALESCE(SUM(platform_fee),0)::text AS fee,
            COALESCE(SUM(royalty_pool),0)::text AS pool FROM license_orders WHERE paid_at >= $1 AND paid_at < $2`, [start, end])).rows[0];
    const counts = (await client.query(`SELECT p.song_id,t.artist_id,count(*)::int AS count FROM play_logs p JOIN tracks t ON t.id=p.song_id
            WHERE p.played_at >= $1 AND p.played_at < $2 GROUP BY p.song_id,t.artist_id ORDER BY p.song_id`, [start, end])).rows;
    const pool = Number(collected.pool);
    if (!Number.isSafeInteger(pool) || !Number.isSafeInteger(Number(collected.total))) throw fail(500, 'Tổng kỳ vượt giới hạn số nguyên.');
    const amounts = allocate(pool, counts.map(c => c.count)),
      recipients = new Map(),
      snapshot = [];
    for (let i = 0; i < counts.length; i++) {
      const track = counts[i];
      let owners = (await client.query('SELECT user_id,share_bps,right_type FROM royalty_splits WHERE song_id=$1 ORDER BY user_id,right_type', [track.song_id])).rows;
      if(!owners.length||owners.some(o=>o.right_type==='legacy_unclassified'))throw fail(409,'Cần phân loại đủ hai lớp quyền trước khi đối soát.');
      if (owners.reduce((sum, o) => sum + o.share_bps, 0) !== 10000) throw fail(409, 'Tổng đồng sở hữu của một bài không đủ 100%.');
      const shares = allocate(amounts[i], owners.map(o => o.share_bps));
      snapshot.push({
        song_id: track.song_id,
        valid_plays: track.count,
        amount: amounts[i],
        owners: owners.map((o, j) => ({
          ...o,
          amount: shares[j]
        }))
      });
      const countedOwners=new Set();
      owners.forEach((o, j) => {
        const r = recipients.get(o.user_id) || {
          gross: 0,
          plays: 0
        };
        r.gross += shares[j];
        if(!countedOwners.has(o.user_id))r.plays += track.count;
        countedOwners.add(o.user_id);
        recipients.set(o.user_id, r);
      });
    }
    const totalPlays = counts.reduce((s, c) => s + c.count, 0);
    const result = (await client.query(`INSERT INTO royalty_periods(period_month,collected_amount,platform_fee,royalty_pool,total_valid_plays,
            unallocated_amount,tax_bps,minimum_payout,allocation,created_by) VALUES($1,$2,$3,$4,$5,$6,$7,200000,$8,$9) RETURNING *`, [body.period_month, collected.total, collected.fee, pool, totalPlays, totalPlays ? 0 : pool, tax, JSON.stringify(snapshot), userId])).rows[0];
    for (const [artist, r] of recipients) {
      const withheld = Number(BigInt(r.gross) * BigInt(tax) / 10000n),
        net = r.gross - withheld;
      await client.query(`INSERT INTO payouts(artist_id,period_month,total_valid_plays,gross_amount,tax_withheld,net_amount,eligible)
                VALUES($1,$2,$3,$4,$5,$6,$7)`, [artist, body.period_month, r.plays, r.gross, withheld, net, net >= 200000]);
    }
    return result;
  });
}
async function markPaid(payoutId, body, recordedBy) {
  const reference=body?.payment_ref ?? body?.payment_reference;
  if(body?.payment_ref&&body?.payment_reference&&body.payment_ref!==body.payment_reference)throw fail(400,'Hai mã tham chiếu không khớp.');
  const inputDate=body?.paid_at;
  const paidAt=new Date(inputDate);
  const calendarDate=typeof inputDate==='string'?new Date(inputDate.slice(0,10)+'T00:00:00Z'):new Date(NaN);
  if(typeof inputDate!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/.test(inputDate)||!Number.isFinite(paidAt.getTime())||!Number.isFinite(calendarDate.getTime())||calendarDate.toISOString().slice(0,10)!==inputDate.slice(0,10)||paidAt>new Date()||!Number.isInteger(recordedBy))throw fail(400,'Cần ngày giờ chuyển khoản thực tế có múi giờ, không được ở tương lai.');
  if (!Number.isSafeInteger(payoutId) || payoutId <= 0 || payoutId > 2147483647 || typeof reference !== 'string' || reference.trim().length < 5 || reference.trim().length > 255) throw fail(400, 'Mã khoản chi hoặc tham chiếu chuyển tiền không hợp lệ.');
  return db.withTransaction(async client => {
    const target = (await client.query('SELECT artist_id FROM payouts WHERE id=$1', [payoutId])).rows[0];
    if (!target) throw fail(404, 'Không tìm thấy khoản chi.');
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`payout:${target.artist_id}`]);
    const pending = (await client.query("SELECT * FROM payouts WHERE artist_id=$1 AND status='pending' ORDER BY period_month,id FOR UPDATE", [target.artist_id])).rows;
    if (!pending.some(p => p.id === payoutId)) throw fail(409, 'Khoản này đã chi trả.');
    for(const row of pending){
      if(paidAt<periodBounds(row.period_month).end)throw fail(400,'Ngày chuyển tiền không được trước khi các kỳ được chi trả kết thúc.');
    }
    const total = pending.reduce((sum, p) => sum + BigInt(p.net_amount), 0n);
    if (total < 200000n) throw fail(409, 'Số dư chưa đạt 200.000 VNĐ.');
    const updated = await client.query("UPDATE payouts SET status='paid',eligible=TRUE,payment_reference=$2,payment_ref=$2,paid_at=$3,recorded_at=NOW(),recorded_by=$4 WHERE id=ANY($1::int[]) RETURNING *", [pending.map(p => p.id), reference.trim(),paidAt,recordedBy]);
    return {
      total_amount: total.toString(),
      payouts: updated.rows
    };
  });
}
module.exports = {
  periodBounds,
  splits,
  settle,
  markPaid
};
