"use client";

import { useCallback, useEffect, useState } from "react";
import { OrderHistory } from "@/components/license-commerce";
import { api } from "@/lib/api";
import { Badge, Button, Card, EmptyState, PageHeader, Skeleton } from "@/components/ui";
import { IconAlert, IconDownload, IconShield } from "@/components/icons";

const STATUS = {
  ACTIVE: { label: "Đang hiệu lực", tone: "success" },
  PENDING: { label: "Chưa kích hoạt", tone: "warning" },
  EXPIRED: { label: "Hết hạn", tone: "neutral" },
  REVOKED: { label: "Đã thu hồi", tone: "danger" },
};

const dateFormatter = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});
const moneyFormatter = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 0 });

function formatDate(value) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? dateFormatter.format(date) : "—";
}

function downloadPathFor(license) {
  return license.pdf_file_path || `/api/certificates/download/${license.certificate_code}`;
}

function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function CertificatesPage() {
  const [licenses, setLicenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [downloading, setDownloading] = useState(null);
  const [downloadError, setDownloadError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const payload = await api.get("/api/subscriptions/my-licenses");
      setLicenses(Array.isArray(payload?.data) ? payload.data : []);
    } catch (err) {
      setLicenses([]);
      setLoadError(err.status === 403 ? "Chỉ tài khoản doanh nghiệp mới có Giấy chứng nhận bản quyền." : err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function onDownload(license) {
    setDownloading(license.certificate_code);
    setDownloadError(null);
    try {
      const blob = await api.download(downloadPathFor(license));
      saveBlob(blob, `${license.certificate_code}.pdf`);
    } catch (err) {
      setDownloadError(`Không tải được ${license.certificate_code}: ${err.message}`);
    } finally {
      setDownloading(null);
    }
  }

  const activeCount = licenses.filter((license) => license.current_status === "ACTIVE").length;

  return (
    <>
      <OrderHistory title="Giấy chứng nhận" />
      <details className="mt-8 rounded-[var(--radius-lg)] border border-[var(--border)] p-4">
      <summary className="cursor-pointer text-sm font-semibold">Chứng nhận từng bài trước đây ({licenses.length})</summary>
      <div className="mt-4">
      <PageHeader
        title="Chứng nhận từng bài (đơn cũ)"
        as="h2"
        subtitle="Giấy chứng nhận bản quyền sử dụng nhạc được cấp sau mỗi đơn hàng đã thanh toán."
        action={
          licenses.length ? (
            <Badge tone="brand">
              <IconShield size={14} aria-hidden="true" /> {activeCount}/{licenses.length} đang hiệu lực
            </Badge>
          ) : null
        }
      />

      {loading ? (
        <Card panel className="space-y-3 p-5" aria-busy="true" aria-label="Đang tải danh sách chứng nhận">
          {[0, 1, 2].map((key) => (
            <Skeleton key={key} className="h-12 w-full" />
          ))}
        </Card>
      ) : loadError ? (
        <Card panel className="p-5">
          <p role="alert" className="flex items-center gap-2 text-sm text-[var(--danger)]">
            <IconAlert size={16} aria-hidden="true" />
            {loadError}
          </p>
          <Button type="button" variant="secondary" size="sm" className="mt-4" onClick={load}>
            Thử lại
          </Button>
        </Card>
      ) : licenses.length === 0 ? (
        <EmptyState
          icon={IconShield}
          title="Chưa có chứng nhận theo đơn từng bài"
          description="Các gói 10 bài và chứng nhận mới được hiển thị trong lịch sử gói phía trên."
        />
      ) : (
        <Card panel className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead className="bg-[var(--bg-elevated)] text-xs text-[var(--fg-subtle)]">
                <tr>
                  <th scope="col" className="px-5 py-3.5 font-semibold">Chứng nhận</th>
                  <th scope="col" className="px-5 py-3.5 font-semibold">Gói bản quyền</th>
                  <th scope="col" className="px-5 py-3.5 font-semibold">Thời hạn</th>
                  <th scope="col" className="px-5 py-3.5 font-semibold">Trạng thái</th>
                  <th scope="col" className="px-5 py-3.5 text-right font-semibold">Tệp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {licenses.map((license) => {
                  const status = STATUS[license.current_status] || { label: license.current_status || "—", tone: "neutral" };
                  const busy = downloading === license.certificate_code;
                  return (
                    <tr key={license.certificate_code} className="transition-colors hover:bg-[var(--surface-hover)]">
                      <td className="px-5 py-4">
                        <p className="font-semibold">{license.track_title}</p>
                        <p className="mt-0.5 text-xs text-[var(--fg-muted)]">{license.artist_name}</p>
                        <p className="mt-1 font-mono text-xs text-[var(--fg-subtle)]">{license.certificate_code}</p>
                      </td>
                      <td className="px-5 py-4 text-[var(--fg-muted)]">
                        <p>{license.package_name}</p>
                        <p className="mt-1 tabular text-xs text-[var(--fg-subtle)]">
                          {license.business_name} · {moneyFormatter.format(Number(license.total_amount) || 0)} VNĐ
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 tabular text-[var(--fg-muted)]">
                        {formatDate(license.valid_from)} – {formatDate(license.valid_until)}
                      </td>
                      <td className="px-5 py-4">
                        <Badge tone={status.tone} className="whitespace-nowrap">{status.label}</Badge>
                        {license.current_status === "REVOKED" ? (
                          <p className="mt-1.5 max-w-[220px] text-xs text-[var(--fg-subtle)]">
                            {formatDate(license.revoked_at)}
                            {license.revoked_reason ? ` · ${license.revoked_reason}` : ""}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => onDownload(license)}
                          disabled={busy}
                          aria-label={`Tải Giấy chứng nhận ${license.certificate_code} (PDF)`}
                        >
                          <IconDownload size={15} aria-hidden="true" />
                          {busy ? "Đang tạo PDF…" : "Tải PDF"}
                        </Button>
                        {license.verify_url ? (
                          <a
                            href={license.verify_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-2 block text-xs text-[var(--fg-subtle)] underline-offset-2 hover:text-[var(--fg)] hover:underline"
                          >
                            Trang xác minh ↗
                          </a>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {downloadError ? (
        <p role="alert" className="mt-3 flex items-center gap-2 text-sm text-[var(--danger)]">
          <IconAlert size={16} aria-hidden="true" />
          {downloadError}
        </p>
      ) : null}
      </div>
      </details>
    </>
  );
}
