"use client";
import {useId} from 'react';
import {Badge,Button} from '@/components/ui';
import {percentToBps} from '@/lib/licensing-ui.mjs';
export const RIGHT_LABELS={copyright:'quyền tác giả',related_rights:'quyền liên quan'};
export function splitProgress(rows) {
  let total=0,invalid=false;
  for(const row of rows){if(row.percentage==='')continue;try{total+=percentToBps(row.percentage);}catch{invalid=true;}}
  return {total,complete:!invalid&&total===10000&&rows.every(r=>Number(r.percentage)>0),invalid};
}
export default function RightsSplitEditor({rows,onChange,owners,userId}) {
  const prefix=useId(),progress=splitProgress(rows),formatted=new Intl.NumberFormat('vi-VN',{maximumFractionDigits:2}).format(progress.total/100);
  const update=(index,key,value)=>onChange(rows.map((r,i)=>i===index?{...r,[key]:value}:r));
  return <div className="min-w-0 space-y-5"><div className="flex flex-wrap items-start justify-between gap-3 rounded-[var(--radius-md)] bg-[var(--surface-hover)] p-3"><div className="min-w-0"><p className="text-sm font-medium">Tổng phần thu nhập của bài</p><p className="mt-1 text-xs text-[var(--fg-muted)]">Cả hai nhóm cộng lại phải bằng 100%. Bạn tự khai báo theo thỏa thuận, hệ thống không mặc định chia đôi.</p></div><Badge tone={progress.complete?'success':'warning'}><span role="status" aria-live="polite">{formatted}% / 100%</span></Badge></div>
    {['copyright','related_rights'].map(type=>{const group=rows.map((row,index)=>({row,index})).filter(({row})=>row.right_type===type);return <fieldset key={type} className="min-w-0 space-y-3"><legend className="mb-3 text-sm font-semibold capitalize">{RIGHT_LABELS[type]}</legend>
      {group.map(({row,index},position)=><div key={index} className="grid min-w-0 gap-3 rounded-[var(--radius-md)] border border-[var(--border)] p-3 sm:grid-cols-[minmax(0,1fr)_110px_auto] sm:items-end"><label htmlFor={`${prefix}-owner-${index}`} className="min-w-0 text-sm">Chủ sở hữu {position+1}<select id={`${prefix}-owner-${index}`} aria-label={`Chủ sở hữu ${RIGHT_LABELS[type]} ${position+1}`} className="select mt-2" required value={row.user_id||userId||''} onChange={e=>update(index,'user_id',e.target.value)}><option value="">Chọn chủ sở hữu</option>{owners.map(owner=><option key={owner.id} value={owner.id}>{owner.name}{Number(owner.id)===Number(userId)?' (bạn)':''}</option>)}</select></label><label htmlFor={`${prefix}-percent-${index}`} className="min-w-0 text-sm">Tỷ lệ thu nhập (%)<input id={`${prefix}-percent-${index}`} aria-label={`Tỷ lệ ${RIGHT_LABELS[type]} ${position+1}`} className="input mt-2" type="number" min="0.01" max="100" step="0.01" inputMode="decimal" required value={row.percentage} onChange={e=>update(index,'percentage',e.target.value)}/></label><Button type="button" size="sm" variant="ghost" className="min-h-10 sm:mb-0.5" disabled={group.length<=1} title={group.length<=1?'Mỗi nhóm phải có ít nhất một chủ sở hữu.':undefined} aria-label={`Xóa chủ sở hữu ${RIGHT_LABELS[type]} ${position+1}`} onClick={()=>onChange(rows.filter((_,i)=>i!==index))}>Xóa</Button></div>)}
      <Button type="button" size="sm" variant="secondary" className="min-h-11 w-full whitespace-normal sm:w-auto" disabled={rows.length>=100} onClick={()=>onChange([...rows,{right_type:type,user_id:'',percentage:''}])}>Thêm chủ sở hữu {RIGHT_LABELS[type]}</Button>
    </fieldset>;})}
    {!progress.complete&&<p className="text-sm text-[var(--fg-muted)]">{progress.invalid?'Kiểm tra tỷ lệ: dùng số từ 0,01 đến 100%, tối đa hai chữ số thập phân.':progress.total>10000?'Tổng đang vượt 100%. Hãy giảm tỷ lệ của một hoặc nhiều người.':`Còn ${new Intl.NumberFormat('vi-VN',{maximumFractionDigits:2}).format((10000-progress.total)/100)}% cần phân bổ.`}</p>}
  </div>;
}
