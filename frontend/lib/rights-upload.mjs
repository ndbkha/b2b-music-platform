import {api} from './api.js';
import {percentToBps} from './licensing-ui.mjs';
export function splitRowsForApi(rows,userId){
 const splits=rows.map(s=>({user_id:Number(s.user_id||userId),right_type:s.right_type,share_bps:percentToBps(s.percentage)}));
 if(splits.length<2||splits.length>100||splits.some(s=>!['copyright','related_rights'].includes(s.right_type)||!Number.isInteger(s.user_id)||s.user_id<=0||!Number.isInteger(s.share_bps)||s.share_bps<=0)||new Set(splits.map(s=>`${s.user_id}:${s.right_type}`)).size!==splits.length||splits.reduce((sum,s)=>sum+s.share_bps,0)!==10000||!['copyright','related_rights'].every(t=>splits.some(s=>s.right_type===t)))throw Error('Tổng tỷ lệ thu nhập hai nhóm phải bằng 100%; cần khai báo cả hai nhóm và không lặp người trong cùng nhóm.');
 return splits;
}

export function rightsDeclaration(value,userId){
 if(!value.attested)throw Error('Cần cam kết có đủ quyền tác giả và quyền liên quan.');
 if(!['in_house','full_cleared'].includes(value.rights_clearance_type))throw Error('Chọn loại hồ sơ quyền.');
 const splits=splitRowsForApi(value.splits,userId);
 if(!value.document&&!value.auth_doc_id)throw Error('Chọn PDF hợp đồng hoặc cam kết ủy quyền.');
 if(value.document&&(!/\.pdf$/i.test(value.document.name)||value.document.type!=='application/pdf'||value.document.size>10*1024*1024))throw Error('Hồ sơ phải là PDF không quá 10 MB.');
 return {rights_clearance_type:value.rights_clearance_type,rights_attested:true,rights_splits:splits,auth_doc_id:value.auth_doc_id};
}
export async function uploadRightsDeclaration(value,userId){
 const declaration=rightsDeclaration(value,userId);
 if(!declaration.auth_doc_id){const form=new FormData();form.append('document',value.document);const result=await api.upload('/api/v1/rights/documents',form);declaration.auth_doc_id=result.data.id;}
 return declaration;
}
export const emptyRights=()=>({rights_clearance_type:'',document:null,auth_doc_id:null,attested:false,splits:[{right_type:'copyright',user_id:'',percentage:''},{right_type:'related_rights',user_id:'',percentage:''}]});
