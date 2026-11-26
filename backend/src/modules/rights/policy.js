const {fail}=require('../licensing/policy');
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function validateSplits(input){
 if(!Array.isArray(input)||input.length<2||input.length>100||input.some(s=>!s||!Number.isInteger(s.user_id)||s.user_id<=0||s.user_id>2147483647||!['copyright','related_rights'].includes(s.right_type)||!Number.isInteger(s.share_bps)||s.share_bps<=0)||
   new Set(input.map(s=>`${s.user_id}:${s.right_type}`)).size!==input.length||input.reduce((sum,s)=>sum+s.share_bps,0)!==10000||!['copyright','related_rights'].every(type=>input.some(s=>s.right_type===type)))throw fail(400,'Khai báo đủ quyền tác giả và quyền liên quan; tổng tỷ lệ thu nhập của hai nhóm phải bằng 100%, không lặp người trong cùng nhóm.');
 return input.map(({user_id,right_type,share_bps})=>({user_id,right_type,share_bps}));
}
function validateDeclaration(body){
 if(body.rights_attested!==true&&body.rights_attested!=='true')throw fail(400,'Cần cam kết có đủ hai lớp quyền và được phép cấp quyền sử dụng qua nền tảng.');
 if(!['full_cleared','in_house'].includes(body.rights_clearance_type)||!UUID.test(body.auth_doc_id||''))throw fail(400,'Cần loại hồ sơ quyền và PDF ủy quyền đã tải lên.');
 let splits=body.rights_splits;
 if(typeof splits==='string'){try{splits=JSON.parse(splits);}catch{throw fail(400,'Split Sheet không hợp lệ.');}}
 return {rights_clearance_type:body.rights_clearance_type,auth_doc_id:body.auth_doc_id,rights_splits:validateSplits(splits)};
}
module.exports={UUID,validateSplits,validateDeclaration};
