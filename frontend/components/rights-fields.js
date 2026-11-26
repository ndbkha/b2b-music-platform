"use client";
import {useEffect,useState} from 'react';
import {api} from '@/lib/api';
import {Button,Field} from '@/components/ui';
export default function RightsFields({value,onChange,userId}){
 const [owners,setOwners]=useState([]),[error,setError]=useState('');
 useEffect(()=>{api.get('/api/v1/rights/owners').then(p=>setOwners(p.data)).catch(e=>setError(e.message));},[]);
 const set=(key,input)=>onChange({...value,[key]:input});
 const update=(index,key,input)=>set('splits',value.splits.map((row,i)=>i===index?{...row,[key]:input}:row));
 return <fieldset className="space-y-4 rounded border border-[var(--border)] p-4"><legend className="px-2 font-semibold">Hồ sơ hai lớp quyền</legend>
  <Field label="Phân loại hồ sơ quyền" htmlFor="rights-type"><select id="rights-type" className="select" required value={value.rights_clearance_type} onChange={e=>set('rights_clearance_type',e.target.value)}><option value="">Chọn loại hồ sơ</option><option value="in_house">Tự sản xuất — sở hữu đầy đủ quyền</option><option value="full_cleared">Đã nhận đầy đủ ủy quyền hai lớp</option></select></Field>
  <Field label="Hợp đồng / cam kết ủy quyền (PDF, tối đa 10 MB)" htmlFor="rights-pdf"><input id="rights-pdf" type="file" accept=".pdf,application/pdf" required={!value.auth_doc_id} onChange={e=>onChange({...value,document:e.target.files?.[0]||null,auth_doc_id:null})} className="input"/></Field>
  {value.auth_doc_id&&<p className="text-sm">Hồ sơ PDF đã lưu; có thể chọn tệp mới để thay thế.</p>}
  <p className="text-sm">Khai báo tỷ lệ thu nhập trên tổng phần của bài. Tổng hai nhóm bằng 100%; mỗi nhóm phải có người nhận. Tỷ lệ do các bên thỏa thuận và có hồ sơ chứng minh.</p>
  {error&&<p role="alert">{error}</p>}
  {['copyright','related_rights'].map(type=><section key={type} className="space-y-3"><h3 className="font-semibold">{type==='copyright'?'Quyền tác giả':'Quyền liên quan'}</h3>{value.splits.map((row,index)=>row.right_type!==type?null:<div key={index} className="flex flex-wrap items-end gap-2"><label className="min-w-0 flex-1 text-sm">Chủ sở hữu {index+1}<select aria-label={`Chủ sở hữu ${type} ${index+1}`} className="select" value={row.user_id||userId} onChange={e=>update(index,'user_id',e.target.value)} required>{owners.map(o=><option key={o.id} value={o.id}>{o.name}</option>)}</select></label><label className="w-28 text-sm">Tỷ lệ %<input aria-label={`Tỷ lệ ${type} ${index+1}`} className="input" type="number" min="0.01" max="100" step="0.01" required value={row.percentage} onChange={e=>update(index,'percentage',e.target.value)}/></label><Button type="button" variant="secondary" onClick={()=>set('splits',value.splits.filter((_,i)=>i!==index))}>Xóa</Button></div>)}<Button type="button" variant="secondary" onClick={()=>set('splits',[...value.splits,{right_type:type,user_id:'',percentage:''}])}>Thêm chủ sở hữu {type==='copyright'?'quyền tác giả':'quyền liên quan'}</Button></section>)}
  <label className="flex items-start gap-3 text-sm"><input type="checkbox" required checked={value.attested} onChange={e=>set('attested',e.target.checked)}/><span>Tôi cam kết có đủ quyền tác giả và quyền liên quan, được phép ủy quyền cho nền tảng cấp phép phát nhạc theo phạm vi đã khai báo; hồ sơ và tỷ lệ phân chia là chính xác.</span></label>
 </fieldset>;
}
