"use client";
import {useCallback,useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {api,getToken} from '@/lib/api';
import {normalizeRole} from '@/lib/roles';
import {Button,Card,PageHeader} from '@/components/ui';
import StorefrontHeader from '@/components/storefront-header';
import {areaIssue} from '@/lib/licensing-ui.mjs';
import {LoadError,LoadingCards,Notice} from './feedback';
import CheckoutFields from './checkout-fields';
import TrackPicker from './track-picker';
import CheckoutSummary from './checkout-summary';
import OrderConfirmation from './order-confirmation';
const emptyValues=()=>({business_name:'',tax_code:'',business_address:'',area_m2:''});
export function Checkout({planKey='starter',renewalId=null}) {
  const [catalog,setCatalog]=useState(null),[tracks,setTracks]=useState([]),[selected,setSelected]=useState([]);
  const [values,setValues]=useState(emptyValues),[sites,setSites]=useState([]),[user,setUser]=useState(null);
  const [loading,setLoading]=useState(true),[loadError,setLoadError]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[order,setOrder]=useState(null),[unavailable,setUnavailable]=useState(0);
  const key=useRef(null),intent=useRef(null),pending=useRef(false);
  const plan=catalog?.data?.find(p=>p.code===planKey);
  const returnPath=`/checkout?plan=${encodeURIComponent(planKey)}${renewalId?`&renewal=${encodeURIComponent(renewalId)}`:''}`;
  const loginUrl=`/login?next=${encodeURIComponent(returnPath)}`;
  const buyer=user&&normalizeRole(user.role)==='client';
  const load=useCallback(async()=>{
    setLoading(true);setLoadError('');
    try{
      const [p,t]=await Promise.all([api.get('/api/v1/plans',{auth:false}),api.get('/api/tracks',{auth:false})]);
      if(!Array.isArray(p.data)||!Array.isArray(t.data))throw Error('Chưa tải được gói và danh sách bài.');
      setCatalog(p);setTracks(t.data);
      if(getToken()){
        const me=await api.get('/api/auth/me');setUser(me.data);
        if(renewalId&&normalizeRole(me.data.role)==='client'){
          const payload=await api.get('/api/v1/orders'),old=payload.data.find(o=>String(o.id)===String(renewalId));
          if(!old?.paid_at||old.status==='REVOKED')throw Error('Đơn này không đủ điều kiện gia hạn. Hãy kiểm tra trong lịch sử đơn hàng.');
          setValues({business_name:old.business_name,tax_code:old.tax_code,business_address:old.business_address,area_m2:String(old.area_m2)});
          setSites((old.locations||[]).slice(1).map(s=>({...s,area_m2:String(s.area_m2)})));
          const ids=(old.tracks||[]).map(s=>s.id),available=ids.filter(id=>t.data.some(track=>track.id===id));
          setSelected(available);setUnavailable(ids.length-available.length);
        }else if(!renewalId){setValues(current=>({...current,business_name:current.business_name||me.data.business_name||'',tax_code:current.tax_code||me.data.tax_code||'',business_address:current.business_address||me.data.business_address||''}));}
      }else setUser(null);
    }catch(e){setLoadError(e.message);}finally{setLoading(false);}
  },[planKey,renewalId]);
  useEffect(()=>{load();},[load]);
  async function submit(event){
    event.preventDefault();if(pending.current)return;setError('');
    if(!buyer){setError('Đăng nhập bằng tài khoản doanh nghiệp để đặt gói.');return;}
    const maximum=Math.max(Number(values.area_m2),...sites.map(s=>Number(s.area_m2)));
    const issue=areaIssue(plan,maximum,sites.length+1);if(issue){setError(issue);return;}
    if(plan.track_limit!==null&&(selected.length!==plan.track_limit||selected.some(id=>!tracks.some(t=>t.id===id)))){setError('Vui lòng chọn đủ các bài đang có trong danh mục.');return;}
    const accepted=new FormData(event.currentTarget).get('accepted_terms')==='on';
    const body={sub_id:plan.id,business_name:values.business_name.trim(),tax_code:values.tax_code.trim(),business_address:values.business_address.trim(),area_m2:Number(values.area_m2),track_ids:[...selected].sort((a,b)=>a-b),accepted_terms:accepted,terms_version:catalog.terms_version,renewal_of:renewalId?Number(renewalId):null};
    if(sites.length)body.locations=[{address:body.business_address,area_m2:body.area_m2},...sites.map(s=>({address:s.address.trim(),area_m2:Number(s.area_m2)}))];
    const snapshot=JSON.stringify(body);if(snapshot!==intent.current){intent.current=snapshot;key.current=crypto.randomUUID();}
    pending.current=true;setBusy(true);
    try{const p=await api.post('/api/v1/orders',{...body,idempotency_key:key.current});setOrder(p.data);}catch(e){setError(e.message);}finally{pending.current=false;setBusy(false);}
  }
  async function confirm(){if(pending.current)return;pending.current=true;setBusy(true);setError('');try{const p=await api.post(`/api/v1/orders/${order.id}/confirm`,{});setOrder(p.data);}catch(e){setError(e.message);}finally{pending.current=false;setBusy(false);}}
  const complete=plan&&(plan.track_limit===null||selected.length===plan.track_limit);
  return <><StorefrontHeader active="pricing"/><main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
    <Link href="/pricing" className="mb-5 inline-flex min-h-11 items-center text-sm text-[var(--fg-muted)] hover:text-[var(--fg)]">← Bảng giá và gói sử dụng</Link>
    <PageHeader title={renewalId?'Gia hạn gói nhạc':'Đăng ký gói nhạc'} subtitle="Kiểm tra thông tin cơ sở và chọn bài. Bạn sẽ xem được đơn đã chốt trước khi thanh toán được xác nhận."/>
    {loading?<LoadingCards label="Đang chuẩn bị thông tin đăng ký…" count={2}/>:loadError?<LoadError message={loadError} retry={load}/>:!plan?<Card className="space-y-3 p-6"><h2 className="font-semibold">Gói này hiện không còn mở bán</h2><p className="text-sm text-[var(--fg-muted)]">Chọn một gói đang có trên bảng giá để tiếp tục.</p><Button as={Link} href="/pricing">Xem gói đang bán</Button></Card>:plan.quote_required?<Notice>Gói này cần báo giá theo phạm vi riêng và chưa hỗ trợ đặt mua trực tiếp. <Link href="/pricing" className="underline">Quay lại bảng giá</Link>.</Notice>:<>
      {error&&<div className="mb-5"><LoadError message={error}/></div>}
      {order?<OrderConfirmation order={order} mockEnabled={catalog.mock_payments_enabled} busy={busy} onConfirm={confirm}/>:<>
        {!buyer&&<div className="mb-5"><Notice action={<Button as={Link} href={loginUrl} size="sm">Đăng nhập tài khoản doanh nghiệp</Button>}>{user?'Tài khoản hiện tại dùng cho nghệ sĩ hoặc quản trị. Bạn cần tài khoản doanh nghiệp để mua gói.':'Đăng nhập trước khi đặt gói để đơn và chứng nhận được lưu đúng tài khoản của bạn.'}</Notice></div>}
        {unavailable>0&&<div className="mb-5"><Notice>{unavailable} bài của đơn cũ hiện không còn đủ điều kiện. Vui lòng chọn lại các bài còn thiếu cho kỳ mới.</Notice></div>}
        <form onSubmit={submit} aria-busy={busy} className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <fieldset disabled={busy} className="min-w-0 space-y-5"><legend className="sr-only">Thông tin đăng ký gói</legend>
            <CheckoutFields plan={plan} values={values} onChange={setValues} sites={sites} onSitesChange={setSites}/>
            <TrackPicker tracks={tracks} selected={selected} onChange={setSelected} limit={plan.track_limit}/>
            <Card className="space-y-4 p-4 sm:p-6"><h2 className="text-lg font-semibold">3. Xác nhận phạm vi sử dụng</h2><p className="text-sm text-[var(--fg-muted)]">Chỉ phát qua MusicB2B Web Player tại các địa chỉ đăng ký, với bài trong danh mục ủy quyền và phạm vi gói. Không bao gồm YouTube, Spotify, đồng bộ TVC, phân phối hoặc chuyển nhượng. Thu hồi sẽ chấm dứt quyền phát.</p><label className="flex min-h-11 cursor-pointer items-start gap-3 py-2"><input type="checkbox" name="accepted_terms" required className="mt-1 h-4 w-4"/><span className="text-sm">Tôi xác nhận thông tin cơ sở chính xác và đồng ý phạm vi sử dụng trên.</span></label><p className="text-xs text-[var(--fg-subtle)]">Phiên bản điều khoản {catalog.terms_version}. Gói gia hạn nối tiếp thời hạn còn lại.</p>
              {buyer?<Button type="submit" className="w-full sm:w-auto" disabled={!complete||busy}>{busy?'Đang tạo đơn…':'Tạo đơn chờ thanh toán'}</Button>:<Button as={Link} href={loginUrl} className="w-full sm:w-auto">Đăng nhập để tạo đơn</Button>}
              {!complete&&<p className="text-sm text-[var(--fg-muted)]">Chọn đủ {plan.track_limit} bài để tiếp tục. Đã chọn {selected.length} bài.</p>}
            </Card>
          </fieldset>
          <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start"><CheckoutSummary plan={plan} siteCount={sites.length+1} selectedCount={selected.length}/></aside>
        </form>
      </>}
    </>}
  </main></>;
}
