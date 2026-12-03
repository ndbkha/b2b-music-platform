"use client";
import {useEffect,useState} from 'react';
import {api} from '@/lib/api';
import {useAuth} from '@/lib/auth';
import RightsFields from '@/components/rights-fields';
import {emptyRights,uploadRightsDeclaration} from '@/lib/rights-upload.mjs';
import {Button,Card,PageHeader} from '@/components/ui';
export default function RightsPage(){
 const {user}=useAuth();const [tracks,setTracks]=useState([]),[id,setId]=useState(''),[value,setValue]=useState(emptyRights),[error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
 useEffect(()=>{api.get('/api/artist/tracks').then(p=>setTracks(p.data)).catch(e=>setError(e.message));},[]);
 function choose(next){setId(next);setValue(emptyRights());setNotice('');}
 async function submit(event){event.preventDefault();setError('');setNotice('');setBusy(true);try{const declaration=await uploadRightsDeclaration(value,user.id);setValue(old=>({...old,auth_doc_id:declaration.auth_doc_id}));await api.put(`/api/v1/tracks/${id}/rights`,declaration);setNotice('Đã bổ sung hồ sơ. Bản nhạc chuyển sang chờ admin kiểm tra lại.');}catch(e){setError(e.message);}finally{setBusy(false);}}
 return <><PageHeader title="Hồ sơ quyền của bản nhạc" subtitle="Bổ sung hợp đồng hoặc cam kết cho bài cũ. Bài chỉ được cấp phép sau khi admin xác nhận đủ hai lớp quyền."/>{error&&<p role="alert">{error}</p>}{notice&&<p role="status">{notice}</p>}<Card className="max-w-3xl p-5"><form className="space-y-5" onSubmit={submit}><label className="block">Chọn bài nhạc<select required className="select" value={id} onChange={e=>choose(e.target.value)}><option value="">Chọn bài của bạn</option>{tracks.map(t=><option key={t.id} value={t.id}>{t.title} · {t.rights_reviewed_at?'Đã kiểm tra':'Cần hồ sơ'}</option>)}</select></label>{id&&<RightsFields value={value} onChange={setValue} userId={user?.id}/>}<Button disabled={busy||!id}>Gửi hồ sơ để duyệt</Button></form></Card></>;
}
