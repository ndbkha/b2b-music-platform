const crypto = require('node:crypto');
const db = require('../../config/db');
const {
  fail
} = require('./policy');
const orders = require('./orders');
const Subscription = require('../../models/subscription.model');
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
async function checkAccess(userId, trackId) {
  if (!Number.isInteger(trackId) || trackId <= 0 || trackId > 2147483647) throw fail(400, 'Mã bài không hợp lệ.');
  const track = (await db.query("SELECT id FROM tracks WHERE id=$1 AND status='APPROVED' AND rights_reviewed_at IS NOT NULL", [trackId])).rows[0];
  if (!track) throw fail(404, 'Không tìm thấy bài đã duyệt.');
  if (await orders.hasAccess(userId, trackId)) return;
  if (!(await Subscription.findActiveSubscription(userId, trackId))) throw fail(403, 'Không có quyền phát bài này.');
}
async function start(userId, trackId, deviceId) {
  if(!require('../rights/policy').UUID.test(deviceId||''))throw fail(400,'Mã thiết bị không hợp lệ.');
  await checkAccess(userId, trackId);
  const id=crypto.randomUUID();
  await db.withTransaction(async client=>{
    await client.query('INSERT INTO playback_sessions(id,user_id,track_id,device_id) VALUES($1,$2,$3,$4)',[id,userId,trackId,deviceId]);
    await require('./leases').reserve(client,userId,trackId,deviceId,id);
  });
  return {playback_id:id};
}
async function record(userId, body) {
  const trackId = Number(body.track_id),
    seconds = body.played_seconds;
  if (!UUID.test(body.playback_id || '') || typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds <= 30 || seconds > 86400) throw fail(400, 'Lượt nghe phải liên tục, có âm thanh và dài hơn 30 giây.');
  await checkAccess(userId, trackId);
  return db.withTransaction(async client => {
    // Same client/song/day serializes all sessions, not just duplicate reports.
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`play:${userId}:${trackId}`]);
    const session = (await client.query(`SELECT *,EXTRACT(EPOCH FROM (NOW()-started_at)) AS elapsed FROM playback_sessions
            WHERE id=$1 AND user_id=$2 AND track_id=$3 FOR UPDATE`, [body.playback_id, userId, trackId])).rows[0];
    if (!session) throw fail(400, 'Phiên nghe không hợp lệ.');
    await require('./leases').assertStream(userId,trackId,session.device_id,body.playback_id);
    if (Number(session.elapsed) < seconds || Number(session.elapsed) > 86400) throw fail(400, 'Thời gian phiên nghe không khớp.');
    if ((await client.query('SELECT id FROM play_logs WHERE playback_id=$1', [body.playback_id])).rowCount) return {
      recorded: true,
      duplicate: true
    };
    const cap = Number(process.env.DAILY_PLAY_CAP || 5);
    if (!Number.isInteger(cap) || cap < 3 || cap > 5) throw fail(500, 'Cấu hình giới hạn lượt nghe không hợp lệ.');
    const count = (await client.query(`SELECT count(*)::int AS count FROM play_logs WHERE client_id=$1 AND song_id=$2
            AND played_at >= (date_trunc('day',NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh') AT TIME ZONE 'Asia/Ho_Chi_Minh')`, [userId, trackId])).rows[0].count;
    if (count >= cap) return {
      recorded: false,
      capped: true
    };
    await client.query('INSERT INTO play_logs(playback_id,song_id,client_id,played_seconds) VALUES($1,$2,$3,$4)', [body.playback_id, trackId, userId, seconds]);
    return {
      recorded: true
    };
  });
}
module.exports = {
  start,
  record
};
