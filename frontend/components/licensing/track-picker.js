"use client";
import {useState} from 'react';
import Link from 'next/link';
import {Badge,Button,Card} from '@/components/ui';
export default function TrackPicker({tracks,selected,onChange,limit}) {
  const [search,setSearch]=useState('');
  const visible=tracks.filter(t=>`${t.title} ${t.artist_name||''}`.toLocaleLowerCase('vi').includes(search.trim().toLocaleLowerCase('vi')));
  const complete=limit===null||selected.length===limit;
  return <Card className="min-w-0 space-y-4 p-4 sm:p-6"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-lg font-semibold">2. Chọn bài trong gói</h2><p className="mt-1 text-sm text-[var(--fg-muted)]">{limit===null?'Gói áp dụng toàn bộ danh mục đã duyệt.':`Chọn đúng ${limit} bài khác nhau. Bạn có thể bỏ chọn để thay bằng bài khác.`}</p></div><Badge tone={complete?'success':'neutral'}><span role="status" aria-live="polite">Đã chọn {selected.length}{limit!==null?` / ${limit}`:''} bài</span></Badge></div>
    {limit===null?<p className="text-sm">Không cần chọn từng bài cho gói toàn danh mục.</p>:<>
      {tracks.length<limit&&<div role="status" className="rounded-[var(--radius-md)] bg-[var(--surface-hover)] p-3 text-sm">Thư viện hiện có {tracks.length} bài đủ hồ sơ, chưa đủ {limit} bài để đăng ký gói này. <Link className="underline" href="/catalog">Xem danh mục hiện có</Link>.</div>}
      <label className="block text-sm font-medium" htmlFor="track-search">Tìm bài hoặc nghệ sĩ<input id="track-search" type="search" className="input mt-2" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Nhập tên bài hoặc nghệ sĩ"/></label>
      <div className="flex flex-wrap gap-2">{tracks.length===limit&&<Button type="button" variant="secondary" size="sm" disabled={complete} onClick={()=>onChange(tracks.map(t=>t.id))}>Chọn tất cả {limit} bài</Button>}{selected.length>0&&<Button type="button" variant="ghost" size="sm" onClick={()=>onChange([])}>Bỏ chọn tất cả</Button>}</div>
      <fieldset className="max-h-96 min-w-0 space-y-2 overflow-y-auto overscroll-contain rounded-[var(--radius-md)] border border-[var(--border)] p-2"><legend className="sr-only">Danh sách bài đủ điều kiện cấp phép</legend>{visible.length?visible.map(t=>{const checked=selected.includes(t.id),disabled=!checked&&selected.length>=limit;return <label key={t.id} className={`flex min-h-14 min-w-0 items-start gap-3 rounded-[var(--radius-sm)] p-3 ${checked?'bg-[var(--surface-hover)]':disabled?'opacity-60':'cursor-pointer hover:bg-[var(--surface-hover)]'}`}><input type="checkbox" className="mt-1 h-4 w-4" checked={checked} disabled={disabled} onChange={e=>onChange(e.target.checked?[...selected,t.id]:selected.filter(id=>id!==t.id))}/><span className="min-w-0 [overflow-wrap:anywhere]"><span className="block text-sm font-medium">{t.title}</span><small className="mt-1 block text-[var(--fg-subtle)]">{t.artist_name}</small></span></label>;}):<p className="p-4 text-sm text-[var(--fg-muted)]">{search?'Không tìm thấy bài phù hợp. Thử từ khóa khác.':'Chưa có bài đủ điều kiện.'}</p>}</fieldset>
      {complete&&<p className="text-xs text-[var(--fg-subtle)]">Đã đủ số bài. Bỏ chọn một bài nếu bạn muốn chọn bài khác.</p>}
    </>}
  </Card>;
}
