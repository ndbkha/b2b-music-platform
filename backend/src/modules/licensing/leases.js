const db=require('../../config/db');
const {UUID}=require('../rights/policy');
const {fail}=require('./policy');
// A lease outlives an HTTP Range response, because browsers buffer audio.
// Transaction locks make the capacity limit apply across API processes.
async function reserve(client,userId,trackId,deviceId,playbackId){
 if(!UUID.test(deviceId||'')||!UUID.test(playbackId||''))throw fail(400,'Thiếu mã thiết bị hoặc phiên phát hợp lệ.');
 await client.query('SELECT pg_advisory_xact_lock(hashtext($1))',[`stream:${userId}`]);
 const track=(await client.query("SELECT id FROM tracks WHERE id=$1 AND status='APPROVED' AND rights_reviewed_at IS NOT NULL",[trackId])).rows[0];
 if(!track)throw fail(403,'Bản nhạc chưa được xác nhận đủ quyền hoặc đã ngừng cung cấp.');
 await client.query('DELETE FROM active_stream_leases WHERE user_id=$1 AND expires_at<=NOW()',[userId]);
 const entitlements=(await client.query(`SELECT id,'order' AS kind,max_concurrent_streams AS capacity FROM license_orders o
  WHERE user_id=$1 AND status='ACTIVE' AND start_date<=NOW() AND end_date>NOW() AND (track_limit IS NULL OR EXISTS
    (SELECT 1 FROM license_order_tracks t WHERE t.license_order_id=o.id AND t.track_id=$2))
  UNION ALL SELECT id,'subscription' AS kind,max_concurrent_streams AS capacity FROM subscriptions
  WHERE user_id=$1 AND track_id=$2 AND status='ACTIVE' AND start_date<=NOW() AND end_date>NOW() ORDER BY kind,id`,[userId,trackId])).rows;
 if(!entitlements.length)throw fail(403,'Giấy phép không còn hiệu lực cho bài này.');
 for(const entitlement of entitlements){
  const order=entitlement.kind==='order'?entitlement.id:null,subscription=entitlement.kind==='subscription'?entitlement.id:null;
  const occupied=(await client.query(`SELECT count(*)::int AS count FROM active_stream_leases WHERE user_id=$1 AND device_id<>$2
   AND license_order_id IS NOT DISTINCT FROM $3::int AND subscription_id IS NOT DISTINCT FROM $4::int AND expires_at>NOW()`,[userId,deviceId,order,subscription])).rows[0].count;
  if(occupied>=entitlement.capacity)continue;
  await client.query(`INSERT INTO active_stream_leases(user_id,device_id,playback_id,track_id,license_order_id,subscription_id,expires_at)
   VALUES($1,$2,$3,$4,$5,$6,NOW()+INTERVAL '45 seconds') ON CONFLICT(user_id,device_id) DO UPDATE SET
   playback_id=EXCLUDED.playback_id,track_id=EXCLUDED.track_id,license_order_id=EXCLUDED.license_order_id,
   subscription_id=EXCLUDED.subscription_id,expires_at=EXCLUDED.expires_at`,[userId,deviceId,playbackId,trackId,order,subscription]);
  return;
 }
 throw fail(409,'Giấy phép đã được dùng trên thiết bị khác. Hãy dừng phát trên thiết bị đó hoặc chờ phiên cũ hết hạn.');
}
async function heartbeat(userId,playbackId){
 if(!UUID.test(playbackId||''))throw fail(400,'Phiên phát không hợp lệ.');
 return db.withTransaction(async client=>{
  await client.query('SELECT pg_advisory_xact_lock(hashtext($1))',[`stream:${userId}`]);
  const session=(await client.query("SELECT * FROM playback_sessions WHERE id=$1 AND user_id=$2 AND started_at>NOW()-INTERVAL '24 hours'",[playbackId,userId])).rows[0];
  if(!session?.device_id)throw fail(409,'Phiên phát đã hết hạn. Vui lòng chọn lại bài.');
  const current=(await client.query('SELECT playback_id FROM active_stream_leases WHERE user_id=$1 AND device_id=$2',[userId,session.device_id])).rows[0];
  if(current&&current.playback_id!==playbackId)throw fail(409,'Thiết bị đã chuyển sang phiên phát khác.');
  await reserve(client,userId,session.track_id,session.device_id,playbackId);
  return {active:true,expires_in:45};
 });
}
async function assertStream(userId,trackId,deviceId,playbackId=null){
 if(!UUID.test(deviceId||''))throw fail(400,'Cần mở phiên MusicB2B Web Player trước khi phát.');
 const result=await db.query(`SELECT playback_id FROM active_stream_leases WHERE user_id=$1 AND track_id=$2 AND device_id=$3 AND expires_at>NOW() AND ($4::uuid IS NULL OR playback_id=$4)`,[userId,trackId,deviceId,playbackId]);
 if(!result.rowCount)throw fail(409,'Không có phiên phát còn hiệu lực trên thiết bị này.');
}
async function release(userId,playbackId){
 if(!UUID.test(playbackId||''))throw fail(400,'Phiên phát không hợp lệ.');
 await db.query('DELETE FROM active_stream_leases WHERE user_id=$1 AND playback_id=$2',[userId,playbackId]);
 return {released:true};
}
module.exports={reserve,heartbeat,assertStream,release};
