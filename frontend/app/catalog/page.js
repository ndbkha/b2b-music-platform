"use client";
import {useCallback,useEffect,useState} from 'react';
import Link from 'next/link';
import {api} from '@/lib/api';
import {Button,Card,PageHeader} from '@/components/ui';
import StorefrontHeader from '@/components/storefront-header';
export default function Catalog(){
 const [tracks,setTracks]=useState([]),[error,setError]=useState(''),[loading,setLoading]=useState(true),[search,setSearch]=useState('');
 const load=useCallback(async()=>{setLoading(true);setError('');try{const p=await api.get('/api/v1/catalog',{auth:false});setTracks(p.data);}catch(e){setError(e.message);}finally{setLoading(false);}},[]);useEffect(()=>{load();},[load]);
 const visible=tracks.filter(t=>`${t.title} ${t.artist_name} ${t.rights_owners.map(o=>o.name).join(' ')}`.toLocaleLowerCase('vi').includes(search.trim().toLocaleLowerCase('vi')));
 return <><StorefrontHeader/><main className="mx-auto max-w-6xl space-y-5 px-5 py-10"><PageHeader title="Danh mục tác phẩm được ủy quyền" subtitle="Chỉ hiển thị bản nhạc đã được admin kiểm tra hồ sơ quyền tác giả và quyền liên quan, đang được cung cấp trên nền tảng."/><p>Giấy chứng nhận áp dụng cho các bài trong phạm vi gói, được phát trực tiếp qua MusicB2B Web Player tại đúng địa chỉ đăng ký. Không bao gồm nhạc từ YouTube, Spotify hoặc nguồn ngoài hệ thống.</p><label className="block">Tìm tên bài hoặc chủ sở hữu<input className="input" value={search} onChange={e=>setSearch(e.target.value)}/></label>{loading?<p role="status">Đang tải danh mục…</p>:error?<div role="alert">{error}<Button onClick={load}>Thử lại</Button></div>:!visible.length?<p>Chưa có tác phẩm phù hợp đã hoàn tất kiểm tra hồ sơ.</p>:<div className="grid gap-4 md:grid-cols-2">{visible.map(t=><Card key={t.id} className="space-y-2 p-5"><h2 className="font-semibold">{t.title}</h2><p>{t.artist_name}</p>{['copyright','related_rights'].map(type=><p key={type} className="text-sm">{type==='copyright'?'Chủ sở hữu quyền tác giả':'Chủ sở hữu quyền liên quan'}: {t.rights_owners.filter(o=>o.right_type===type).map(o=>o.name).join(', ')||'—'}</p>)}</Card>)}</div>}<Link href="/pricing" className="inline-block underline">Xem gói cấp phép →</Link></main></>;
}
