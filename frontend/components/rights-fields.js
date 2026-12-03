"use client";
import {useCallback,useEffect,useId,useRef,useState} from 'react';
import {api} from '@/lib/api';
import {Button,Field} from '@/components/ui';
import RightsSplitEditor from './rights-split-editor';
import {LoadError} from './licensing/feedback';
export default function RightsFields({value,onChange,userId}) {
  const [owners,setOwners]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState('');
  const prefix=useId(),fileRef=useRef(null);
  const load=useCallback(async()=>{setLoading(true);setError('');try{const p=await api.get('/api/v1/rights/owners');if(!Array.isArray(p.data))throw Error('Chưa đọc được danh sách chủ sở hữu.');setOwners(p.data);}catch(e){setError(e.message);}finally{setLoading(false);}},[]);
  useEffect(()=>{load();},[load]);
  return <fieldset className="min-w-0 space-y-5 rounded-[var(--radius-lg)] border border-[var(--border)] p-3 sm:p-5"><legend className="px-2 font-semibold">Hồ sơ hai lớp quyền</legend>
    <p className="text-sm text-[var(--fg-muted)]">Cung cấp bằng chứng quyền đối với tác phẩm và bản ghi. Quản trị viên sẽ kiểm tra hồ sơ trước khi bài được cấp phép.</p>
    <Field label="Phân loại hồ sơ quyền" htmlFor={`${prefix}-type`}><select id={`${prefix}-type`} className="select" required value={value.rights_clearance_type} onChange={e=>onChange({...value,rights_clearance_type:e.target.value})}><option value="">Chọn loại hồ sơ</option><option value="in_house">Tự sản xuất — sở hữu đầy đủ quyền</option><option value="full_cleared">Đã nhận đầy đủ ủy quyền hai lớp</option></select></Field>
    <Field label="Hợp đồng / cam kết ủy quyền (PDF, tối đa 10 MB)" htmlFor={`${prefix}-pdf`}><div className="min-w-0 space-y-3 rounded-[var(--radius-md)] bg-[var(--surface-sunken)] p-3"><input ref={fileRef} id={`${prefix}-pdf`} type="file" accept=".pdf,application/pdf" required={!value.auth_doc_id} className="sr-only" onChange={e=>onChange({...value,document:e.target.files?.[0]||null,auth_doc_id:null})}/><p className="text-sm [overflow-wrap:anywhere]">{value.document?value.document.name:value.auth_doc_id?'Hồ sơ PDF đã được lưu':'Chưa chọn hồ sơ PDF'}</p>{value.document&&<p className="text-xs text-[var(--fg-subtle)]">{(value.document.size/1024/1024).toLocaleString('vi-VN',{maximumFractionDigits:2})} MB</p>}<Button type="button" size="sm" variant="secondary" className="min-h-11" onClick={()=>fileRef.current?.click()}>{value.document||value.auth_doc_id?'Thay tệp PDF':'Chọn tệp PDF'}</Button></div></Field>
    <div className="space-y-3"><h2 className="text-base font-semibold">Phân chia phần thu nhập</h2>{loading?<p role="status" className="text-sm text-[var(--fg-muted)]">Đang tải danh sách chủ sở hữu…</p>:error?<LoadError message={error} retry={load}/>:<RightsSplitEditor rows={value.splits} onChange={splits=>onChange({...value,splits})} owners={owners} userId={userId}/>}</div>
    <label className="flex cursor-pointer items-start gap-3 border-t border-[var(--border)] pt-4 text-sm"><input type="checkbox" required className="mt-1 h-4 w-4" checked={value.attested} onChange={e=>onChange({...value,attested:e.target.checked})}/><span>Tôi cam kết có đủ quyền tác giả và quyền liên quan, được phép ủy quyền cho nền tảng cấp phép phát nhạc theo phạm vi đã khai báo; hồ sơ và tỷ lệ phân chia là chính xác.</span></label>
  </fieldset>;
}
