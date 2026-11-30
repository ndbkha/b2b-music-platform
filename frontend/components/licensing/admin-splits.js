"use client";
import {useCallback,useEffect,useState} from 'react';
import {api} from '@/lib/api';
import {emptyRights,splitRowsForApi} from '@/lib/rights-upload.mjs';
import RightsSplitEditor from '@/components/rights-split-editor';
import {Button,Card,Field} from '@/components/ui';
import {LoadError,Notice} from './feedback';
export default function AdminSplits() {
 const [tracks,setTracks]=useState([]),[owners,setOwners]=useState([]),[song,setSong]=useState(''),[rows,setRows]=useState([]),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const load=useCallback(async()=>{setLoading(true);setError('');try{const [t,o]=await Promise.all([api.get('/api/admin/tracks'),api.get('/api/v1/rights/owners')]);setTracks(t.data.filter(track=>track.rights_reviewed_at));setOwners(o.data);}catch(e){setError(e.message);}finally{setLoading(false);}},[]);
 useEffect(()=>{load();},[load]);
 function select(id){setSong(id);setNotice('');const track=tracks.find(t=>String(t.id)===id);setRows(track?.rights_splits?.length?track.rights_splits.map(r=>({...r,percentage:String(r.share_bps/100)})):emptyRights().splits);}
 async function save(event){event.preventDefault();if(busy)return;setError('');setNotice('');setBusy(true);try{const splits=splitRowsForApi(rows);await api.put(`/api/v1/admin/royalty-splits/${song}`,{splits});setTracks(current=>current.map(t=>String(t.id)===song?{...t,rights_splits:splits}:t));setNotice('Đã lưu tỷ lệ đồng sở hữu. Kỳ đã đối soát giữ nguyên số liệu.');}catch(e){setError(e.message);}finally{setBusy(false);}}
 return <Card className="min-w-0 space-y-4 p-4 sm:p-5"><h2 className="font-semibold">Phân chia thu nhập theo chủ sở hữu</h2><p className="text-sm text-[var(--fg-muted)]">Chọn bài đã được xác nhận hồ sơ quyền. Thay đổi tỷ lệ phải theo thỏa thuận của các bên.</p>{loading?<p role="status">Đang tải bài và chủ sở hữu…</p>:<>{error&&<LoadError message={error} retry={load}/>}<form onSubmit={save}><fieldset disabled={busy} className="min-w-0 space-y-4"><Field label="Bài hát đã xác nhận quyền" htmlFor="split-song"><select id="split-song" className="select" value={song} onChange={e=>select(e.target.value)} required><option value="">Chọn bài hát</option>{tracks.map(t=><option key={t.id} value={t.id}>{t.title} · {t.artist_name}</option>)}</select></Field>{!tracks.length&&<p className="text-sm text-[var(--fg-muted)]">Chưa có bài được xác nhận hồ sơ quyền.</p>}{song&&<><RightsSplitEditor rows={rows} onChange={setRows} owners={owners}/><Button disabled={busy}>{busy?'Đang lưu…':'Lưu tỷ lệ'}</Button></>}</fieldset></form></>}{notice&&<Notice>{notice}</Notice>}</Card>;
}
