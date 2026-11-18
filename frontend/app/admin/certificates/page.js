"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Badge, Button, Card, EmptyState, Field, PageHeader } from "@/components/ui";
import { IconAlert, IconCheckCircle, IconSearch, IconShield } from "@/components/icons";

const STATUS = {
  ACTIVE: { label: "Đang hiệu lực", tone: "success" },
  PENDING: { label: "Chưa kích hoạt", tone: "warning" },
  EXPIRED: { label: "Hết hạn", tone: "neutral" },
  REVOKED: { label: "Đã thu hồi", tone: "danger" },
};

const REASON_MIN = 5;
const REASON_MAX = 500;

const dateFormatter = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

function formatDate(value) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? dateFormatter.format(date) : "—";
}

function Notice({ tone, children }) {
  const color = tone === "danger" ? "var(--danger)" : "var(--success)";
  const Icon = tone === "danger" ? IconAlert : IconCheckCircle;
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className="mb-5 flex items-start gap-2.5 rounded-[var(--radius-md)] border p-3 text-sm"
      style={{
        color,
        borderColor: `color-mix(in srgb, ${color} 40%, transparent)`,
        background: `color-mix(in srgb, ${color} 10%, transparent)`,
      }}
    >
      <Icon size={18} className="mt-px shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}

export default function AdminCertificatesPage() {
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [searchInput, setSearchInput] = useState("");
  const [filters, setFilters] = useState({ search: "", status: "" });
  const [target, setTarget] = useState(null);
  const [reason, setReason] = useState("");
  const [revokeError, setRevokeError] = useState(null);
  const [revoking, setRevoking] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (filters.search) params.set("search", filters.search);
      if (filters.status) params.set("status", filters.status);
      const query = params.toString();
      const payload = await api.get(`/api/certificates${query ? `?${query}` : ""}`);
      setCertificates(Array.isArray(payload?.data) ? payload.data : []);
    } catch (err) {
      setCertificates([]);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    load();
  }, [load]);

  function openRevoke(certificate) {
    setTarget(certificate);
    setReason("");
    setRevokeError(null);
    setNotice(null);
  }

  async function onRevoke(event) {
    event.preventDefault();
    const trimmed = reason.trim();
    if (trimmed.length < REASON_MIN || trimmed.length > REASON_MAX) {
      setRevokeError(`Lý do thu hồi phải từ ${REASON_MIN} đến ${REASON_MAX} ký tự.`);
      return;
    }
    setRevoking(true);
    setRevokeError(null);
    try {
      const payload = await api.patch(`/api/certificates/${target.certificate_code}/revoke`, { reason: trimmed });
      const revoked = payload.data;
      setCertificates((prev) =>
        prev.map((c) =>
          c.certificate_code === revoked.certificate_code
            ? { ...c, current_status: "REVOKED", revoked_at: revoked.revoked_at, revoked_reason: revoked.revoked_reason }
            : c,
        ),
      );
      setNotice(`Đã thu hồi ${revoked.certificate_code}. Bản quyền của đơn ${revoked.order_batch_code} đã chấm dứt.`);
      setTarget(null);
    } catch (err) {
      setRevokeError(err.message);
    } finally {
      setRevoking(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Giấy chứng nhận"
        subtitle="Tra cứu Giấy chứng nhận bản quyền đã cấp và thu hồi khi có vi phạm."
      />

      {notice ? <Notice tone="success">{notice}</Notice> : null}
      {error ? <Notice tone="danger">{error}</Notice> : null}

      <form
        className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end"
        onSubmit={(event) => {
          event.preventDefault();
          setFilters((prev) => ({ ...prev, search: searchInput.trim() }));
        }}
      >
        <Field label="Tìm kiếm" htmlFor="cert-search" className="flex-1">
          <div className="relative">
            <IconSearch
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--fg-subtle)]"
              aria-hidden="true"
            />
            <input
              id="cert-search"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="input pl-9"
              placeholder="Mã chứng nhận, mã đơn, doanh nghiệp, email, bản nhạc…"
              maxLength={100}
            />
          </div>
        </Field>
        <Field label="Trạng thái" htmlFor="cert-status" className="sm:w-48">
          <select
            id="cert-status"
            value={filters.status}
            onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value }))}
            className="select"
          >
            <option value="">Tất cả</option>
            {Object.entries(STATUS).map(([value, { label }]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <Button type="submit" variant="secondary">
          Tìm
        </Button>
      </form>

      {target ? (
        <Card panel className="mb-5 border-[color-mix(in_srgb,var(--danger)_45%,transparent)] p-5">
          <form onSubmit={onRevoke} className="space-y-4">
            <div>
              <h2 className="text-base font-bold">
                Thu hồi <span className="font-mono">{target.certificate_code}</span>
              </h2>
              <p className="mt-1 text-sm text-[var(--fg-muted)]">
                {target.business_name} · {target.track_title}
              </p>
              <p className="mt-3 flex items-start gap-2 text-sm text-[var(--danger)]">
                <IconAlert size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>
                  Không hoàn tác được. Bản quyền của đơn {target.order_batch_code} sẽ chấm dứt ngay: doanh nghiệp không
                  phát được bài nhạc này nữa, trang xác minh và file PDF sẽ hiện &ldquo;Đã thu hồi&rdquo;.
                </span>
              </p>
            </div>
            <Field
              label="Lý do thu hồi"
              htmlFor="revoke-reason"
              hint={`Doanh nghiệp sẽ thấy lý do này. ${reason.trim().length}/${REASON_MAX} ký tự.`}
              error={revokeError}
            >
              <textarea
                id="revoke-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="textarea"
                maxLength={REASON_MAX}
                placeholder="Ví dụ: Giao dịch bị hoàn tiền theo yêu cầu ngân hàng."
                required
                autoFocus
              />
            </Field>
            <div className="flex gap-2">
              <Button type="submit" variant="danger" disabled={revoking}>
                {revoking ? "Đang thu hồi…" : "Xác nhận thu hồi"}
              </Button>
              <Button type="button" variant="ghost" onClick={() => setTarget(null)} disabled={revoking}>
                Huỷ
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

      <Card panel>
        {loading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="skeleton h-14 w-full" />
            ))}
          </div>
        ) : certificates.length === 0 ? (
          <EmptyState
            icon={IconShield}
            title="Không có Giấy chứng nhận nào"
            description={filters.search || filters.status ? "Thử bỏ bớt điều kiện lọc." : "Chưa có đơn hàng nào được thanh toán."}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] text-sm">
              <caption className="sr-only">Danh sách Giấy chứng nhận bản quyền</caption>
              <thead>
                <tr className="border-b border-[var(--border)] text-left text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
                  <th scope="col" className="px-4 py-3">Chứng nhận</th>
                  <th scope="col" className="px-2 py-3">Doanh nghiệp</th>
                  <th scope="col" className="px-2 py-3">Bản nhạc</th>
                  <th scope="col" className="px-2 py-3">Thời hạn</th>
                  <th scope="col" className="px-2 py-3">Trạng thái</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 text-right">Hành động</th>
                </tr>
              </thead>
              <tbody>
                {certificates.map((c) => {
                  const status = STATUS[c.current_status] || { label: c.current_status || "—", tone: "neutral" };
                  const revoked = c.current_status === "REVOKED";
                  return (
                    <tr
                      key={c.certificate_code}
                      className="border-b border-[var(--border)] align-top last:border-0 hover:bg-[var(--surface-hover)]"
                    >
                      <td className="px-4 py-3">
                        <p className="whitespace-nowrap font-mono text-xs font-semibold">{c.certificate_code}</p>
                        <p className="mt-1 whitespace-nowrap font-mono text-xs text-[var(--fg-subtle)]">{c.order_batch_code}</p>
                      </td>
                      <td className="max-w-[220px] px-2 py-3">
                        <p className="truncate font-semibold">{c.business_name}</p>
                        <p className="truncate text-xs text-[var(--fg-subtle)]">{c.business_email}</p>
                      </td>
                      <td className="max-w-[200px] px-2 py-3">
                        <p className="truncate">{c.track_title}</p>
                        <p className="truncate text-xs text-[var(--fg-subtle)]">{c.artist_name}</p>
                      </td>
                      <td className="whitespace-nowrap px-2 py-3 tabular text-[var(--fg-muted)]">
                        {formatDate(c.valid_from)} – {formatDate(c.valid_until)}
                      </td>
                      <td className="max-w-[240px] px-2 py-3">
                        <Badge tone={status.tone} className="whitespace-nowrap">{status.label}</Badge>
                        {revoked ? (
                          <p className="mt-1.5 text-xs text-[var(--fg-subtle)]">
                            {formatDate(c.revoked_at)}
                            {c.revoked_by_email ? ` · ${c.revoked_by_email}` : ""}
                            {c.revoked_reason ? <span className="mt-0.5 block">{c.revoked_reason}</span> : null}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant="danger"
                          size="sm"
                          disabled={revoked || revoking}
                          onClick={() => openRevoke(c)}
                          aria-label={`Thu hồi ${c.certificate_code}`}
                        >
                          {revoked ? "Đã thu hồi" : "Thu hồi"}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
