"use client";

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { api, getToken } from '@/lib/api';
import { Button, Card, Field, PageHeader } from '@/components/ui';
import StorefrontHeader from '@/components/storefront-header';
const money = value => `${Number(value).toLocaleString('vi-VN')} VNĐ`;
const area = {
  starter: 'Dưới 50 m²',
  business: '50–150 m²',
  enterprise: 'Trên 150 m² hoặc chuỗi cơ sở',
  project: 'TVC, sự kiện · báo giá riêng'
};
const statusLabel = {
  PENDING: 'Chờ hiệu lực / thanh toán',
  ACTIVE: 'Đang hiệu lực',
  EXPIRED: 'Hết hạn',
  REVOKED: 'Đã thu hồi'
};
const date = value => value ? new Date(value).toLocaleDateString('vi-VN') : '—';
export function Pricing() {
  const [plans, setPlans] = useState([]),
    [error, setError] = useState('');
  useEffect(() => {
    api.get('/api/v1/plans', {
      auth: false
    }).then(p => setPlans(p.data)).catch(e => setError(e.message));
  }, []);
  return <>
    <StorefrontHeader />
    <main className="mx-auto max-w-6xl px-5 py-12">
      <PageHeader title="Gói sử dụng nhạc cho doanh nghiệp" subtitle="Chọn 10 bài đã duyệt. Một chứng nhận cho cả gói, có mã QR tra cứu hiệu lực." />
      {error && <p role="alert">
        {error}
      </p>}
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
        {plans.map(p => <Card key={p.id} className="flex flex-col gap-5 p-6">
          <h2 className="text-xl font-semibold">
            {p.name}
          </h2>
          <p>
            {area[p.code.split('-')[0]]}
          </p>
          <p className="text-2xl font-bold">
            {money(p.price)}
            <span className="block text-sm font-normal">
              {p.quote_required ? 'Giá tham khảo từ / bài' : `${p.duration_months} tháng${p.code.split('-')[0] === 'enterprise' ? ' / cơ sở' : ''}`}
            </span>
          </p>
          {!p.quote_required && <p>{money(Number(p.price) / p.duration_months)}/tháng · thanh toán theo kỳ</p>}
          {!p.quote_required && <p>{p.track_limit ?? 'Toàn bộ'} bài · phát nhạc nền tại cơ sở đã đăng ký</p>}
          {p.quote_required ? <p className="text-sm">Cần thống nhất riêng tác phẩm, nội dung, kênh phát hành và thời hạn trước khi cấp phép.</p> : <Link className="mt-auto underline" href={`/checkout?plan=${p.code}`}>Chọn gói {p.name} →</Link>}
        </Card>)}
      </div>
      <p className="mt-8 text-sm">Chứng nhận do nền tảng phát hành theo phạm vi quyền được cấp. Không bao gồm quyền đồng bộ quảng cáo hoặc tái phân phối.</p>
      <Link href="/app/certificates" className="mt-4 inline-block underline">Xem chứng nhận và lịch sử đơn hàng</Link>
    </main>
  </>;
}
export function Checkout({
  planKey = 'starter',
  renewalId = null
}) {
  const [catalog, setCatalog] = useState(null),
    [tracks, setTracks] = useState([]),
    [selected, setSelected] = useState([]),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [order, setOrder] = useState(null),
    [renewal, setRenewal] = useState(null);
  const key = useRef(null),
    intent = useRef(null);
  const plan = catalog?.data?.find(p => p.code === planKey);
  useEffect(() => {
    Promise.all([api.get('/api/v1/plans', {
      auth: false
    }), api.get('/api/tracks', {
      auth: false
    })]).then(([p, t]) => {
      setCatalog(p);
      setTracks(t.data || t.tracks || []);
    }).catch(e => setError(e.message));
    if (renewalId && getToken()) api.get('/api/v1/orders').then(p => {
      const old = p.data.find(o => String(o.id) === String(renewalId));
      if (old) {
        setRenewal(old);
        setSelected(old.tracks.map(t => t.id));
      }
    }).catch(e => setError(e.message));
  }, [renewalId]);
  async function submit(event) {
    event.preventDefault();
    setError('');
    if (!getToken()) {
      setError('Vui lòng đăng nhập tài khoản doanh nghiệp trước khi đặt gói.');
      return;
    }
    const data = Object.fromEntries(new FormData(event.currentTarget));
    let sites;
    try {
      sites = data.additional_sites?.trim() ? data.additional_sites.trim().split('\n').map(line => {
        const at = line.lastIndexOf('|');
        if (at < 1) throw Error('Mỗi cơ sở thêm cần có dạng Địa chỉ | Diện tích.');
        return {
          address: line.slice(0, at).trim(),
          area_m2: Number(line.slice(at + 1))
        };
      }) : [];
    } catch (e) {
      setError(e.message);
      return;
    }
    const body = {
      sub_id: plan.id,
      business_name: data.business_name,
      tax_code: data.tax_code,
      business_address: data.business_address,
      area_m2: Number(data.area_m2),
      track_ids: selected,
      accepted_terms: data.accepted_terms === 'on',
      terms_version: catalog.terms_version,
      renewal_of: renewalId ? Number(renewalId) : null
    };
    if (sites.length) body.locations = [{
      address: data.business_address,
      area_m2: Number(data.area_m2)
    }, ...sites];
    const snapshot = JSON.stringify(body);
    if (snapshot !== intent.current) {
      intent.current = snapshot;
      key.current = crypto.randomUUID();
    }
    setBusy(true);
    try {
      const p = await api.post('/api/v1/orders', {
        ...body,
        idempotency_key: key.current
      });
      setOrder(p.data);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function confirm() {
    setBusy(true);
    setError('');
    try {
      const p = await api.post(`/api/v1/orders/${order.id}/confirm`, {});
      setOrder(p.data);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return <>
    <StorefrontHeader />
    <main className="mx-auto max-w-3xl px-5 py-10">
      <PageHeader title={renewalId ? 'Gia hạn gói nhạc' : 'Đăng ký gói nhạc'} subtitle="Giá và thời hạn được máy chủ xác định. Thông tin cơ sở sẽ được ghi trên chứng nhận." />
      {error && <p role="alert" className="mb-5 text-[var(--danger)]">
        {error}
      </p>}
      {!plan ? <p>Đang tải gói… <Link href="/pricing">Xem bảng giá</Link></p> : order ? <Card className="space-y-4 p-6">
        <h2 className="text-xl font-semibold">Đơn {order.order_code}</h2>
        <p>{money(order.price)} · {statusLabel[order.status] || order.status}</p>
        {order.paid_at ? <>
          <p>Thời hạn: {date(order.start_date)} – {date(order.end_date)}</p>
          <p>Chứng nhận {order.certificate_code}</p>
          <Link href="/app/certificates" className="underline">Tải PDF trong kho chứng nhận →</Link>
        </> : <>
          <p>Đơn đang chờ xác nhận thanh toán. Quản trị viên có thể kích hoạt sau khi đối chiếu giao dịch.</p>
          {catalog.mock_payments_enabled && <>
            <p className="text-sm">Chế độ thử nghiệm: không chuyển tiền thật.</p>
            <Button disabled={busy} onClick={confirm}>Xác nhận đã chuyển khoản (mô phỏng)</Button>
          </>}
        </>}
      </Card> : <form onSubmit={submit} className="space-y-6">
        <Card className="space-y-4 p-6">
          <h2 className="text-xl font-semibold">{plan.name} · {money(plan.price)} / {plan.duration_months} tháng{plan.code.split('-')[0] === 'enterprise' ? ' / cơ sở' : ''}</h2>
          <p>
            {area[plan.code.split('-')[0]]}
          </p>
          {[['business_name', 'Tên doanh nghiệp / cơ sở'], ['tax_code', 'Mã số thuế'], ['business_address', 'Địa chỉ cơ sở'], ['area_m2', 'Diện tích sử dụng (m²)']].map(([name, label]) => <Field key={`${name}-${renewal?.id || ''}`} label={label} htmlFor={name}>
            <input className="input" id={name} name={name} defaultValue={renewal?.[name] ?? ''} type={name === 'area_m2' ? 'number' : 'text'} min={name === 'area_m2' ? '0.01' : undefined} step={name === 'area_m2' ? '0.01' : undefined} maxLength={name === 'business_address' ? 1000 : 255} required />
          </Field>)}
          {plan.code.split('-')[0] === 'enterprise' && <Field label="Cơ sở bổ sung (mỗi dòng: Địa chỉ | Diện tích m²)" htmlFor="additional_sites">
            <textarea id="additional_sites" name="additional_sites" className="input" defaultValue={renewal?.locations?.slice(1).map(s => `${s.address} | ${s.area_m2}`).join('\n') || ''} />
          </Field>}
        </Card>
        <Card className="space-y-3 p-6">
          <h2 className="font-semibold">Chọn {plan.track_limit ?? 'các'} bài · đã chọn {selected.length}</h2>
          {tracks.length < (plan.track_limit || 0) && <p role="status">Thư viện hiện có {tracks.length} bài. Cần đủ {plan.track_limit} bài đã duyệt để đăng ký gói này.</p>}
          <div className="max-h-80 space-y-2 overflow-y-auto">
            {tracks.map(t => <label key={t.id} className="flex gap-3 rounded border border-[var(--border)] p-3">
              <input type="checkbox" checked={selected.includes(t.id)} onChange={e => setSelected(old => e.target.checked ? [...old, t.id] : old.filter(id => id !== t.id))} disabled={!selected.includes(t.id) && plan.track_limit !== null && selected.length >= plan.track_limit} />
              <span>
                {t.title}
                <small className="block">
                  {t.artist_name}
                </small>
              </span>
            </label>)}
          </div>
        </Card>
        <Card className="space-y-4 p-6">
          <p className="text-sm">Gói chỉ cho phép phát trực tiếp qua MusicB2B Web Player tại đúng cơ sở đăng ký, đối với bài thuộc danh mục ủy quyền và phạm vi gói. Không bao gồm YouTube, Spotify hoặc nguồn ngoài hệ thống; không cho phép đồng bộ TVC, phân phối hoặc chuyển nhượng. Gia hạn nối tiếp thời hạn còn lại. Thu hồi sẽ chấm dứt quyền phát. Phiên bản điều khoản {catalog.terms_version}.</p>
          <label className="flex gap-3">
            <input name="accepted_terms" type="checkbox" required />
            <span>Tôi xác nhận thông tin cơ sở chính xác và đồng ý phạm vi sử dụng trên.</span>
          </label>
          <Button type="submit" disabled={busy || plan.quote_required || plan.track_limit !== null && selected.length !== plan.track_limit}>
            {busy ? 'Đang tạo đơn…' : 'Tạo đơn chờ thanh toán'}
          </Button>
          <Link className="ml-4 underline" href="/login">Đăng nhập</Link>
        </Card>
      </form>}
    </main>
  </>;
}
export function OrderHistory({
  admin = false
}) {
  const [orders, setOrders] = useState([]),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(null);
  const load = () => api.get('/api/v1/orders').then(p => setOrders(p.data)).catch(e => setError(e.message));
  useEffect(() => {
    load();
  }, []);
  async function activate(o) {
    setBusy(o.id);
    setError('');
    try {
      await api.post(`/api/v1/admin/orders/${o.id}/activate`, {});
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(null);
    }
  }
  async function download(o) {
    setBusy(o.id);
    setError('');
    try {
      const blob = await api.download(o.pdf_url),
        url = URL.createObjectURL(blob),
        a = document.createElement('a');
      a.href = url;
      a.download = `${o.certificate_code}.pdf`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(null);
    }
  }
  return <section className="space-y-4">
    <PageHeader title={admin ? 'Đơn hàng cấp phép' : 'Gói nhạc và đơn hàng'} subtitle="Theo dõi thanh toán, thời hạn và chứng nhận của từng gói." />
    <Link href="/pricing" className="inline-block underline">Mua gói nhạc →</Link>
    {error && <p role="alert">
      {error}
    </p>}
    {!orders.length && <p>Chưa có đơn hàng.</p>}
    {orders.map(o => <Card key={o.id} className="space-y-3 p-5">
      <h2 className="font-semibold">{o.plan_name} · {o.business_name}</h2>
      <p>{o.order_code} · {money(o.price)} · {statusLabel[o.status] || o.status}</p>
      <p>{o.area_m2} m² · {o.locations.length} cơ sở · {o.tracks.length} bài</p>
      <p>{date(o.start_date)} – {date(o.end_date)}</p>
      <div className="flex flex-wrap items-center gap-4">
        {admin && o.status === 'PENDING' && !o.paid_at && <Button disabled={busy === o.id} onClick={() => activate(o)}>Xác nhận thanh toán và kích hoạt</Button>}
        {o.certificate_code && <>
          <Button disabled={busy === o.id} onClick={() => download(o)}>Tải PDF</Button>
          <a href={o.verify_url} className="underline" target="_blank" rel="noreferrer">Xác minh QR</a>
          {!admin && o.status !== 'REVOKED' && <Link className="underline" href={`/checkout?plan=${o.plan_code}&renewal=${o.id}`}>Gia hạn</Link>}
          {admin && <Link href="/admin/certificates" className="underline">Quản lý / thu hồi chứng nhận</Link>}
        </>}
      </div>
    </Card>)}
  </section>;
}
