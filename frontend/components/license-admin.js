"use client";

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Button, Card, Field, PageHeader } from '@/components/ui';
const money = v => `${Number(v).toLocaleString('vi-VN')} VNĐ`;
export function RoyaltyPanel({
  admin = false
}) {
  const [rows, setRows] = useState([]),
    [error, setError] = useState(''),
    [notice, setNotice] = useState(''),
    [busy, setBusy] = useState(false);
  const load = () => api.get('/api/v1/payouts').then(p => setRows(p.data)).catch(e => setError(e.message));
  useEffect(() => {
    load();
  }, []);
  async function settle(event) {
    event.preventDefault();
    const f = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const p = await api.post('/api/v1/admin/royalties/settle', {
        period_month: f.month,
        tax_bps: Number(f.tax_bps),
        tax_policy_confirmed: f.confirmed === 'on'
      });
      setNotice(`Đã chốt ${p.data.period_month}: quỹ ${money(p.data.royalty_pool)}, ${p.data.total_valid_plays} lượt hợp lệ, chưa phân bổ ${money(p.data.unallocated_amount)}.`);
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function splits(event) {
    event.preventDefault();
    const f = Object.fromEntries(new FormData(event.currentTarget));
    setError('');
    setNotice('');
    try {
      const input = f.splits.split('\n').filter(Boolean).map(line => {
        const [id, percent,rightType] = line.split('|');
        return {
          user_id: Number(id),
          share_bps: Math.round(Number(percent) * 100),
          right_type:rightType?.trim()
        };
      });
      await api.put(`/api/v1/admin/royalty-splits/${f.song}`, {
        splits: input
      });
      setNotice('Đã lưu tỷ lệ đồng sở hữu.');
    } catch (e) {
      setError(e.message);
    }
  }
  async function paid(event, row) {
    event.preventDefault();
    const f = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError('');
    try {
      await api.patch(`/api/v1/admin/payouts/${row.id}/paid`, {
        payment_ref: f.reference,
        paid_at:new Date(f.paid_at).toISOString()
      });
      setNotice('Đã ghi nhận tham chiếu chi trả. Toàn bộ số dư chờ của nghệ sĩ được ghi nhận cùng tham chiếu; thao tác này không chuyển tiền qua ngân hàng.');
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return <section className="space-y-5">
    <PageHeader title="Đối soát tiền bản quyền" subtitle="Phân bổ quỹ theo lượt nghe hợp lệ; lịch sử thể hiện rõ phí, khấu trừ và số tiền nhận." />
    {error && <p role="alert">
      {error}
    </p>}
    {notice && <p role="status">
      {notice}
    </p>}
    {admin && <div className="grid gap-5 md:grid-cols-2">
      <Card className="p-5">
        <form onSubmit={settle} className="space-y-4">
          <h2 className="font-semibold">Chốt tháng đã kết thúc</h2>
          <Field label="Tháng đối soát" htmlFor="royalty-month">
            <input id="royalty-month" name="month" type="month" className="input" required />
          </Field>
          <Field label="Khấu trừ thuế (điểm cơ bản: 100 = 1%)" htmlFor="royalty-tax">
            <input id="royalty-tax" name="tax_bps" type="number" min="0" max="10000" step="1" className="input" required />
          </Field>
          <label className="flex gap-3">
            <input type="checkbox" name="confirmed" required />
            <span>Tôi đã kiểm tra chính sách thuế áp dụng cho kỳ này.</span>
          </label>
          <p className="text-sm">Kỳ đã chốt giữ nguyên số liệu. Doanh thu tính theo tiền thu trong tháng; tiền chưa có lượt nghe được ghi riêng chưa phân bổ.</p>
          <Button disabled={busy}>Chốt đối soát</Button>
        </form>
      </Card>
      <Card className="p-5">
        <form onSubmit={splits} className="space-y-4">
          <h2 className="font-semibold">Đồng sở hữu tác phẩm</h2>
          <Field label="ID bài hát" htmlFor="split-song">
            <input id="split-song" name="song" type="number" min="1" required className="input" />
          </Field>
          <Field label="Mỗi dòng: ID nghệ sĩ | tỷ lệ % | copyright hoặc related_rights (tổng hai nhóm 100%)" htmlFor="split-users">
            <textarea id="split-users" name="splits" required className="input" placeholder="2 | 60 | copyright&#10;2 | 40 | related_rights" />
          </Field>
          <Button disabled={busy}>Lưu tỷ lệ</Button>
        </form>
      </Card>
    </div>}
    {!rows.length && <p>Chưa có khoản đối soát.</p>}
    {rows.map(r => <Card key={r.id} className="space-y-2 p-5">
      <h2 className="font-semibold">{r.period_month}{admin ? ` · Nghệ sĩ #${r.artist_id}` : ''} · {r.status === 'paid' ? 'Đã chi trả' : 'Chờ chi trả'}</h2>
      <p>{r.total_valid_plays} lượt hợp lệ · Trước khấu trừ: {money(r.gross_amount)}</p>
      <p>Thuế: {money(r.tax_withheld)} · Thực nhận: {money(r.net_amount)}</p>
      <p className="text-sm">
        {r.balance_eligible || r.status === 'paid' ? 'Đủ mức chi trả tối thiểu 200.000 VNĐ.' : 'Chưa đủ mức chi trả tối thiểu 200.000 VNĐ; tiếp tục giữ trong lịch sử.'}
      </p>
      {r.due_at&&<p className={r.overdue?'text-[var(--danger)]':'text-sm'}>Mốc đối soát 6 tháng: {new Date(r.due_at).toLocaleDateString('vi-VN')}{r.overdue?' · Đang quá hạn, cần xử lý':''}</p>}
      {r.paid_at&&<p>Thực tế chuyển: {new Date(r.paid_at).toLocaleString('vi-VN')} · Ghi nhận: {new Date(r.recorded_at||r.paid_at).toLocaleString('vi-VN')}</p>}
      {r.payment_reference && <p>Tham chiếu: {r.payment_reference}</p>}
      {admin && r.status === 'pending' && r.balance_eligible && <form className="flex flex-wrap gap-3" onSubmit={e => paid(e, r)}>
        <label>Thời điểm thực tế chuyển khoản<input name="paid_at" type="datetime-local" className="input" required/></label>
        <label>Tham chiếu chuyển khoản<input name="reference" className="input" minLength="5" maxLength="255" required /></label>
        <Button disabled={busy}>Ghi nhận đã trả</Button>
      </form>}
    </Card>)}
  </section>;
}
export function PlanAdmin() {
  const [rows, setRows] = useState([]),
    [error, setError] = useState(''),
    [notice, setNotice] = useState('');
  const load = () => api.get('/api/v1/admin/plans').then(p => setRows(p.data)).catch(e => setError(e.message));
  useEffect(() => {
    load();
  }, []);
  async function save(event, id) {
    event.preventDefault();
    setError('');
    setNotice('');
    const f = Object.fromEntries(new FormData(event.currentTarget));
    const body = {
      code: f.code,
      name: f.name,
      price: Number(f.price),
      duration_months: Number(f.duration_months),
      track_limit: f.track_limit ? Number(f.track_limit) : null,
      platform_fee_bps: Number(f.platform_fee_bps),
      region_tier:f.region_tier||'tier_1',
      max_concurrent_streams:Number(f.max_concurrent_streams||1),
      active: f.active === 'on',
      quote_required: f.quote_required === 'on'
    };
    try {
      if (id) await api.put(`/api/v1/admin/plans/${id}`, body);else await api.post('/api/v1/admin/plans', body);
      setNotice('Đã lưu gói; đơn đã tạo giữ nguyên giá và thời hạn.');
      await load();
    } catch (e) {
      setError(e.message);
    }
  }
  const form = p => <form onSubmit={e => save(e, p.id)} className="grid gap-3 sm:grid-cols-2">
    {[['code', 'Mã phạm vi (starter, business, enterprise, project; có thể thêm hậu tố)'], ['name', 'Tên gói'], ['price', 'Giá VNĐ / cơ sở'], ['duration_months', 'Thời hạn tháng'], ['track_limit', 'Số bài (để trống: toàn thư viện)'], ['platform_fee_bps', 'Phí quản lý: 100 = 1%']].map(([name, label]) => <label key={name} className="text-sm">
      {label}
      <input name={name} className="input" type={['code', 'name'].includes(name) ? 'text' : 'number'} defaultValue={p[name] ?? ''} readOnly={name === 'code' && !!p.id} required={name !== 'track_limit'} />
    </label>)}
    <label>Khu vực<select name="region_tier" className="select" defaultValue={p.region_tier||'tier_1'}><option value="tier_1">Tier 1</option><option value="tier_2">Tier 2</option><option value="tier_3">Tier 3</option></select></label>
    <label>Luồng đồng thời / cơ sở<input name="max_concurrent_streams" type="number" min="1" max="100" defaultValue={p.max_concurrent_streams||1} className="input" required/></label>
    <label><input name="active" type="checkbox" defaultChecked={p.active} /> Đang bán</label>
    <label><input name="quote_required" type="checkbox" defaultChecked={p.quote_required} /> Báo giá riêng</label>
    <Button type="submit">Lưu gói</Button>
    {p.id && <Button type="button" variant="secondary" onClick={async () => {
      try {
        await api.delete(`/api/v1/admin/plans/${p.id}`);
        await load();
      } catch (e) {
        setError(e.message);
      }
    }}>Ngừng bán</Button>}
  </form>;
  return <section className="space-y-5">
    <PageHeader title="Quản lý gói cấp phép" subtitle="Giá mới áp dụng cho đơn mới. Ngừng bán vẫn giữ toàn bộ lịch sử và chứng nhận." />
    {error && <p role="alert">
      {error}
    </p>}
    {notice && <p role="status">
      {notice}
    </p>}
    {rows.map(p => <Card key={p.id} className="p-5">
      {form(p)}
    </Card>)}
    <Card className="space-y-3 p-5">
      <h2 className="font-semibold">Thêm phiên bản gói</h2>
      {form({
        active: true,
        platform_fee_bps: 4000,
        duration_months: 12,
        track_limit: 10
      })}
    </Card>
  </section>;
}
