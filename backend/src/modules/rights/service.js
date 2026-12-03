const fs=require('node:fs/promises');
const path=require('node:path');
const crypto=require('node:crypto');
const db=require('../../config/db');
const {uploadDirectory}=require('../../config/upload');
const {fail}=require('../licensing/policy');
const {validateDeclaration,validateSplits}=require('./policy');
const media=require('../../config/private-media');
const documentDir=path.join(uploadDirectory,'rights');
async function saveDocument(userId,file){
 if(!file||!Buffer.isBuffer(file.buffer)||file.buffer.length>10*1024*1024||file.mimetype!=='application/pdf'||!/\.pdf$/i.test(file.originalname)||file.buffer.subarray(0,5).toString()!=='%PDF-')throw fail(400,'Hồ sơ phải là PDF hợp lệ, tối đa 10 MB.');
 const id=crypto.randomUUID(),fileName=`${id}.pdf`;
 if(media.usesR2()){
  const location=await media.putPrivateFile('rights',fileName,file.buffer,file.buffer.length);
  try{await db.query('INSERT INTO rights_documents(id,owner_id,file_name) VALUES($1,$2,$3)',[id,userId,location]);}
  catch(error){
   try{await media.deletePrivateFile(location,'rights');}catch(cleanupError){console.error('R2 evidence cleanup failed:',cleanupError);}
   throw error;
  }
  return {id};
 }
 await fs.mkdir(documentDir,{recursive:true});const target=path.join(documentDir,fileName);
 await fs.writeFile(target,file.buffer,{flag:'wx',mode:0o600});
 try{await db.query('INSERT INTO rights_documents(id,owner_id,file_name) VALUES($1,$2,$3)',[id,userId,fileName]);}
 catch(e){await fs.rm(target,{force:true});throw e;}
 return {id};
}
async function validateSubmission(userId,body,client=db){
 const declaration=validateDeclaration(body);
 const document=(await client.query('SELECT id FROM rights_documents WHERE id=$1 AND owner_id=$2',[declaration.auth_doc_id,userId])).rows[0];
 if(!document)throw fail(400,'Hồ sơ PDF không thuộc tài khoản tải lên.');
 const ids=[...new Set(declaration.rights_splits.map(s=>s.user_id))];
 const owners=await client.query("SELECT id FROM users WHERE id=ANY($1::int[]) AND role='ARTIST' AND is_active=TRUE",[ids]);
 if(owners.rows.length!==ids.length)throw fail(400,'Chủ sở hữu phải là tài khoản nghệ sĩ đang hoạt động.');
 return declaration;
}
async function attach(client,track,userId,declaration){
 const result=await client.query(`UPDATE tracks SET rights_clearance_type=$2,auth_doc_id=$3,auth_doc_url=$4,
  rights_attested_at=NOW(),rights_splits=$5,rights_reviewed_at=NULL,rights_reviewed_by=NULL,status='PENDING',updated_at=NOW() WHERE id=$1 RETURNING *`,
 [track.id,declaration.rights_clearance_type,declaration.auth_doc_id,`/api/v1/tracks/${track.id}/rights-document`,JSON.stringify(declaration.rights_splits)]);
 await client.query("INSERT INTO rights_review_events(track_id,actor_id,action,auth_doc_id,declaration) VALUES($1,$2,'SUBMITTED',$3,$4)",[track.id,userId,declaration.auth_doc_id,JSON.stringify(declaration)]);
 return result.rows[0];
}
async function resubmit(trackId,userId,body){
 return db.withTransaction(async client=>{
  const track=(await client.query('SELECT id FROM tracks WHERE id=$1 AND artist_id=$2 FOR UPDATE',[trackId,userId])).rows[0];
  if(!track)throw fail(404,'Không tìm thấy bản nhạc của bạn.');
  return attach(client,track,userId,await validateSubmission(userId,body,client));
 });
}
async function documentFor(trackId,user){
 const result=await db.query(`SELECT d.file_name FROM tracks t JOIN rights_documents d ON d.id=t.auth_doc_id WHERE t.id=$1 AND ($2::boolean OR t.artist_id=$3)`,[trackId,user.role==='ADMIN',user.id]);
 const name=result.rows[0]?.file_name;
 if(media.keyFor(name,'rights'))return name;
 if(!name||!/^[-a-f0-9]{36}\.pdf$/.test(name))throw fail(404,'Không tìm thấy hồ sơ.');
 return path.join(documentDir,name);
}
async function openDocument(trackId,user){
 const location=await documentFor(trackId,user);
 if(media.keyFor(location,'rights')){
  const size=await media.sizeOf(location,'rights');
  if(size===null)throw fail(404,'Không tìm thấy hồ sơ.');
  return {size,source:await media.readPrivateFile(location,'rights')};
 }
 try{
  const info=await fs.lstat(location);
  if(!info.isFile())throw fail(404,'Không tìm thấy hồ sơ.');
  return {size:info.size,source:require('node:fs').createReadStream(location)};
 }catch(error){if(error.code==='ENOENT')throw fail(404,'Không tìm thấy hồ sơ.');throw error;}
}
async function approve(client,track,userId,confirmed){
 if(confirmed!==true)throw fail(400,'Admin cần xác nhận đã đọc và kiểm tra hồ sơ ủy quyền của cả hai lớp quyền.');
 if(!track.rights_attested_at||!track.auth_doc_id||!['full_cleared','in_house'].includes(track.rights_clearance_type))throw fail(409,'Bản nhạc chưa đủ hồ sơ hai lớp quyền; nghệ sĩ cần bổ sung.');
 const splits=validateSplits(track.rights_splits);
 try{
  const location=await documentFor(track.id,{id:userId,role:'ADMIN'});
  if(media.keyFor(location,'rights')){
   if(await media.sizeOf(location,'rights')===null)throw fail(404,'Không tìm thấy hồ sơ.');
  }else await fs.access(location);
 }catch{throw fail(409,'Hồ sơ PDF không còn sẵn có; nghệ sĩ cần nộp lại trước khi duyệt.');}
 await client.query('DELETE FROM royalty_splits WHERE song_id=$1',[track.id]);
 for(const s of splits)await client.query('INSERT INTO royalty_splits(song_id,user_id,right_type,share_bps) VALUES($1,$2,$3,$4)',[track.id,s.user_id,s.right_type,s.share_bps]);
 await client.query('UPDATE tracks SET rights_reviewed_at=NOW(),rights_reviewed_by=$2 WHERE id=$1',[track.id,userId]);
 await client.query("INSERT INTO rights_review_events(track_id,actor_id,action,auth_doc_id,declaration) VALUES($1,$2,'APPROVED',$3,$4)",[track.id,userId,track.auth_doc_id,JSON.stringify(splits)]);
}
async function catalog(){
 return (await db.query(`SELECT t.id,t.title,t.artist_name,t.rights_clearance_type,t.rights_reviewed_at,
  COALESCE((SELECT json_agg(json_build_object('name',COALESCE(u.artist_name,u.full_name),'right_type',s.right_type) ORDER BY s.right_type,u.id)
   FROM royalty_splits s JOIN users u ON u.id=s.user_id WHERE s.song_id=t.id AND s.right_type IN('copyright','related_rights')),'[]') AS rights_owners
  FROM tracks t WHERE t.status='APPROVED' AND t.rights_reviewed_at IS NOT NULL ORDER BY t.title,t.id`)).rows;
}
module.exports={saveDocument,validateSubmission,attach,resubmit,documentFor,openDocument,approve,catalog};
