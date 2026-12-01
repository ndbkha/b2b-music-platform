"use client";
import {useCallback,useEffect,useState} from 'react';
import Link from 'next/link';
import {api} from '@/lib/api';
import {Badge,Button,Card,PageHeader} from '@/components/ui';
import {IconCheck,IconShield} from '@/components/icons';
import StorefrontHeader from '@/components/storefront-header';
import {displayPlans,money,scopeOf} from '@/lib/licensing-ui.mjs';
import {LoadingCards,LoadError} from './feedback';
const AREA={starter:'Một cơ sở dưới 50 m²',business:'Một cơ sở từ 50 đến 150 m²',enterprise:'Trên 150 m² hoặc nhiều cơ sở'};
function PlanCard({plan}) {
  const tracks=plan.track_limit===null?'Toàn bộ danh mục đã duyệt':`${plan.track_limit} bài do bạn chọn`;
  return <Card className="flex min-w-0 flex-col p-5 sm:p-6">
    <div className="mb-5 space-y-2"><h2 className="break-words text-xl font-semibold">{plan.name}</h2><p className="text-sm text-[var(--fg-muted)]">{AREA[scopeOf(plan)]}</p></div>
    <p className="text-2xl font-semibold tabular-nums [overflow-wrap:anywhere]">{money(plan.price)}</p>
    <p className="mt-1 text-sm text-[var(--fg-muted)]">Cho {plan.duration_months} tháng / cơ sở</p>
    <p className="mt-3 border-b border-[var(--border)] pb-5 text-sm text-[var(--fg-subtle)]">Tương đương {money(Number(plan.price)/plan.duration_months)}/tháng. Thanh toán theo kỳ.</p>
    <ul className="my-5 flex-1 space-y-3 text-sm">{[tracks,`${plan.max_concurrent_streams} luồng phát đồng thời / cơ sở`,'Một chứng nhận PDF cho cả đơn','Tra cứu hiệu lực bằng mã QR'].map(text=><li key={text} className="flex items-start gap-2"><IconCheck size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--brand-400)]"/><span>{text}</span></li>)}</ul>
    <Button as={Link} href={`/checkout?plan=${encodeURIComponent(plan.code)}`} className="w-full" aria-label={`Chọn gói ${plan.name}`}>Chọn gói {plan.name}</Button>
  </Card>;
}
export function Pricing() {
  const [plans,setPlans]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState('');
  const load=useCallback(async()=>{setLoading(true);setError('');try{const p=await api.get('/api/v1/plans',{auth:false});if(!Array.isArray(p.data))throw Error('Chưa đọc được bảng giá. Vui lòng thử lại.');setPlans(displayPlans(p.data));}catch(e){setError(e.message);}finally{setLoading(false);}},[]);
  useEffect(()=>{load();},[load]);
  const packages=plans.filter(p=>!p.quote_required),projects=plans.filter(p=>p.quote_required);
  return <><StorefrontHeader active="pricing"/><main className="mx-auto max-w-6xl space-y-7 px-4 py-8 sm:px-6 sm:py-12">
    <div><Badge tone="brand"><IconShield size={14} aria-hidden="true"/>Cấp phép nhạc cho cơ sở kinh doanh</Badge><div className="mt-4"><PageHeader title="Chọn gói phù hợp với cơ sở của bạn" subtitle="Chọn nhạc đã có hồ sơ quyền, đăng ký địa điểm và nhận chứng nhận sau khi thanh toán được xác nhận."/></div><p className="max-w-3xl text-sm text-[var(--fg-muted)]">Bảng giá tối ưu cho Hà Nội, TP.HCM và các đô thị loại I. Giá khu vực khác cần được xác nhận riêng. <Link href="/catalog" className="font-medium text-[var(--fg)] underline underline-offset-4">Xem danh mục trước khi chọn gói</Link></p></div>
    {loading?<LoadingCards label="Đang lấy bảng giá hiện hành…"/>:error?<LoadError message={error} retry={load}/>:<>
      {!packages.length?<Card className="p-6"><p>Hiện chưa có gói đang mở bán. Vui lòng quay lại sau.</p></Card>:<div className="grid items-stretch gap-5 md:grid-cols-2 xl:grid-cols-3">{packages.map(plan=><PlanCard key={plan.id} plan={plan}/>)}</div>}
      {projects.map(plan=><Card key={plan.id} className="flex min-w-0 flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6"><div className="max-w-2xl space-y-2"><Badge tone="neutral">Báo giá riêng</Badge><h2 className="text-xl font-semibold">{plan.name}</h2><p className="text-sm text-[var(--fg-muted)]">Dành cho TVC, sự kiện hoặc nhu cầu đồng bộ. Cần thống nhất tác phẩm, nội dung, kênh phát hành và thời hạn trước khi cấp phép. Chưa hỗ trợ đặt mua trực tiếp.</p></div><p className="shrink-0 text-lg font-semibold tabular-nums">Từ {money(plan.price)}<span className="block text-sm font-normal text-[var(--fg-subtle)]">Giá tham khảo / bài</span></p></Card>)}
    </>}
    <section className="grid gap-4 border-t border-[var(--border)] pt-6 sm:grid-cols-3" aria-label="Các bước đăng ký">{[['1','Chọn gói và bài hát','Giá, số bài và thời hạn hiển thị theo cấu hình hiện hành.'],['2','Đăng ký đúng cơ sở','Tên cơ sở, MST, địa chỉ và diện tích sẽ được ghi trên giấy phép.'],['3','Nhận chứng nhận và phát nhạc','Quyền phát bắt đầu sau khi đơn được xác nhận và đến thời hạn sử dụng.']].map(([step,title,description])=><div key={step} className="flex items-start gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--surface-hover)] text-sm">{step}</span><div><h2 className="text-sm font-semibold">{title}</h2><p className="mt-1 text-sm text-[var(--fg-muted)]">{description}</p></div></div>)}</section>
    <p className="text-xs text-[var(--fg-subtle)]">Giấy phép chỉ bao phủ danh mục và địa điểm đã đăng ký khi phát qua MusicB2B Web Player; không bao gồm nguồn nhạc ngoài hệ thống.</p>
    <Link href="/app/certificates" className="inline-block py-2 text-sm underline underline-offset-4">Xem chứng nhận và lịch sử đơn hàng →</Link>
  </main></>;
}
