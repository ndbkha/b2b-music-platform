"use client";
import {useCallback,useEffect,useState} from 'react';
import Link from 'next/link';
import {useAuth} from '@/lib/auth';
import {normalizeRole} from '@/lib/roles';
import {api} from '@/lib/api';
import {loadLibraryTracks} from '@/lib/track-library.mjs';
import {orderState,money} from '@/lib/licensing-ui.mjs';
import {Button,Card,PageHeader} from '@/components/ui';
import {LoadError,LoadingCards} from '@/components/licensing/feedback';
export default function ActivityOverview({admin=false}) {
  const {user}=useAuth(),artist=normalizeRole(user?.role)==='artist';
  const [data,setData]=useState(null),[error,setError]=useState(''),[loading,setLoading]=useState(true);
  const load=useCallback(async()=>{
    if(!user)return;
    setLoading(true);setError('');
    try {
      const [tracks,financial]=await Promise.all([loadLibraryTracks({role:user.role}),api.get(artist?'/api/v1/payouts':'/api/v1/orders')]);
      setData({tracks,financial:financial.data});
    }catch(e){setError(e.message);}finally{setLoading(false);}
  },[user,artist]);
  useEffect(()=>{load();},[load]);
  const pending=data?.tracks.filter(t=>t.status==='pending')||[];
  const metrics=data?[
    [artist?'Nhạc của tôi':'Bài đã duyệt',artist?data.tracks.length:data.tracks.filter(t=>t.status==='published').length,admin?'/catalog':'/app/library'],
    ...(artist||admin?[['Bài chờ duyệt',pending.length,admin?'/admin/review':'/app/library']]:[]),
    [artist?'Tiền chờ chi trả':'Đơn chờ thanh toán',artist?money(data.financial.filter(r=>r.status==='pending').reduce((v,r)=>v+Number(r.net_amount),0)):data.financial.filter(r=>orderState(r).key==='awaiting_payment').length,artist?'/app/royalties':admin?'/admin/orders':'/app/billing'],
    ...(!artist?[['Giấy phép có hiệu lực',data.financial.filter(r=>orderState(r).key==='active').length,admin?'/admin/orders':'/app/certificates']]:[])
  ]:[];
  return <section className="space-y-6"><PageHeader title={admin?'Tổng quan duyệt':'Tổng quan'} subtitle={artist?'Theo dõi bản nhạc, hồ sơ xét duyệt và khoản thu nhập đã đối soát.':'Theo dõi nội dung và trạng thái cấp phép từ các giao dịch đã lưu.'} action={<Button as={Link} href={admin?'/admin/review':artist?'/app/uploads':'/pricing'}>{admin?'Duyệt nội dung':artist?'Đăng tải nhạc':'Chọn gói cấp phép'}</Button>}/>
    {loading?<LoadingCards/>:error?<LoadError message={error} retry={load}/>:<><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{metrics.map(([label,value,href])=><Link className="card block min-w-0 p-5 hover:border-[var(--border-strong)]" href={href} key={label}><h2 className="text-sm text-[var(--fg-muted)]">{label}</h2><p className="mt-3 break-words text-2xl font-semibold">{value}</p></Link>)}</div>
    {!artist&&<p className="text-xs text-[var(--fg-muted)]">Số đơn được tính trong danh sách API hiện trả về, tối đa 500 đơn gần nhất.</p>}
    <Card className="p-5"><h2 className="text-lg font-semibold">{admin?'Hàng đợi cần xử lý':'Bước tiếp theo'}</h2>{admin?<><p className="my-3 text-sm text-[var(--fg-muted)]">{pending.length?`${pending.length} bản nhạc đang chờ kiểm tra hồ sơ.`:'Hàng đợi trống — không có bản nhạc chờ duyệt.'}</p><ul className="divide-y divide-[var(--border)]">{pending.slice(0,5).map(t=><li key={t.id} className="break-words py-3 text-sm">{t.title} · {t.artist}</li>)}</ul></>:<div className="mt-4 grid gap-3 sm:grid-cols-2">{(artist?[
      ['Bổ sung hồ sơ quyền','Khai báo hai nhóm quyền, PDF ủy quyền và tổng tỷ lệ thu nhập 100%.','/app/rights'],['Theo dõi bản nhạc','Xem nhạc đang duyệt và lý do từ chối để bổ sung.','/app/library']
    ]:[['Chọn nhạc và phạm vi sử dụng','Chọn gói theo diện tích, số cơ sở và danh sách bài hát.','/pricing'],['Nhận giấy chứng nhận','Sau khi xác nhận thanh toán, tải PDF và kiểm tra hiệu lực bằng QR.','/app/certificates']]).map(([title,description,href])=><Link key={href} href={href} className="rounded-[var(--radius-md)] border border-[var(--border)] p-4 hover:bg-[var(--surface-hover)]"><h3 className="font-medium">{title}</h3><p className="mt-2 text-sm text-[var(--fg-muted)]">{description}</p></Link>)}</div>}</Card></>}
  </section>;
}
