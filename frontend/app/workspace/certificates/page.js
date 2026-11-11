"use client";

import { useEffect, useState } from "react";
import StorefrontHeader from "@/components/storefront-header";
import { Badge, Button, Card, PageHeader } from "@/components/ui";
import { IconDownload, IconShield } from "@/components/icons";
import { STOREFRONT_CERTIFICATES, STOREFRONT_STORAGE_KEY } from "@/lib/storefront";

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => {
    const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return entities[character];
  });
}

export default function CertificatesPage() {
  const [organizationName, setOrganizationName] = useState("Công ty Minh Anh");
  const [downloadError, setDownloadError] = useState("");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STOREFRONT_STORAGE_KEY);
      if (saved) {
        const workspace = JSON.parse(saved);
        if (workspace.organizationName) setOrganizationName(workspace.organizationName);
      }
    } catch {
      setOrganizationName("Công ty Minh Anh");
    }
  }, []);

  function downloadCertificate(certificate) {
    const printWindow = window.open("", "_blank", "width=900,height=700");
    if (!printWindow) {
      setDownloadError("Trình duyệt đang chặn cửa sổ in. Hãy cho phép cửa sổ bật lên để tạo PDF.");
      return;
    }

    setDownloadError("");
    const safeOrganization = escapeHtml(organizationName);
    const safeTitle = escapeHtml(certificate.title);
    const safeScope = escapeHtml(certificate.scope);
    const safeCode = escapeHtml(certificate.code);
    const safeIssuedAt = escapeHtml(certificate.issuedAt);
    const safeExpiresAt = escapeHtml(certificate.expiresAt);

    printWindow.document.open();
    printWindow.document.write(`<!doctype html>
      <html lang="vi"><head><meta charset="utf-8"><title>${safeCode} - Giấy chứng nhận</title>
      <style>
        *{box-sizing:border-box}body{margin:0;padding:48px;color:#17211b;font:16px/1.6 Arial,sans-serif;background:#fff}
        main{max-width:760px;margin:0 auto;border:8px double #285d46;padding:48px 56px;text-align:center}
        .eyebrow{font-size:12px;font-weight:700;letter-spacing:2px;color:#285d46}.mark{width:64px;height:64px;margin:24px auto;border:2px solid #285d46;border-radius:50%;display:grid;place-items:center;color:#285d46;font-size:30px}
        h1{margin:0 0 8px;font-size:28px;line-height:1.3}.lead{margin:0;color:#516258}.org{margin:28px 0;font-size:22px;font-weight:700}.detail{margin:6px 0}.meta{margin-top:32px;padding-top:20px;border-top:1px solid #cbd6cf;display:flex;justify-content:space-between;text-align:left;font-size:13px}
        @media print{body{padding:0}main{min-height:100vh}}
      </style></head><body><main>
      <p class="eyebrow">B2B MUSIC · BẢN GHI ĐIỆN TỬ</p><div class="mark">✓</div>
      <h1>GIẤY CHỨNG NHẬN QUYỀN SỬ DỤNG NHẠC</h1><p class="lead">Chứng nhận cấp cho đơn vị có thông tin dưới đây</p>
      <p class="org">${safeOrganization}</p><p class="detail"><strong>Tác phẩm / thư viện:</strong> ${safeTitle}</p>
      <p class="detail"><strong>Phạm vi sử dụng:</strong> ${safeScope}</p>
      <div class="meta"><span>Mã chứng nhận: ${safeCode}<br>Ngày cấp: ${safeIssuedAt}</span><span>Hiệu lực đến<br><strong>${safeExpiresAt}</strong></span></div>
      </main><script>window.onload=function(){window.focus();window.print();};</script></body></html>`);
    printWindow.document.close();
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--fg)]">
      <StorefrontHeader active="certificates" />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <PageHeader
          title="Kho Giấy Chứng Nhận"
          subtitle="Danh sách chứng nhận quyền sử dụng nhạc đã cấp cho doanh nghiệp."
          action={<Badge tone="brand"><IconShield size={14} /> {STOREFRONT_CERTIFICATES.length} chứng nhận</Badge>}
        />

        <Card panel className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-[var(--bg-elevated)] text-xs uppercase text-[var(--fg-subtle)]">
                <tr>
                  <th scope="col" className="px-5 py-3.5 font-semibold">Chứng nhận</th>
                  <th scope="col" className="px-5 py-3.5 font-semibold">Phạm vi</th>
                  <th scope="col" className="px-5 py-3.5 font-semibold">Ngày cấp</th>
                  <th scope="col" className="px-5 py-3.5 font-semibold">Hiệu lực đến</th>
                  <th scope="col" className="px-5 py-3.5 text-right font-semibold">Tệp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {STOREFRONT_CERTIFICATES.map((certificate) => (
                  <tr key={certificate.code} className="transition-colors hover:bg-[var(--surface-hover)]">
                    <td className="px-5 py-4">
                      <p className="font-semibold">{certificate.title}</p>
                      <p className="mt-1 font-mono text-xs text-[var(--fg-subtle)]">{certificate.code}</p>
                    </td>
                    <td className="px-5 py-4 text-[var(--fg-muted)]">{certificate.scope}</td>
                    <td className="px-5 py-4 tabular text-[var(--fg-muted)]">{certificate.issuedAt}</td>
                    <td className="px-5 py-4 tabular text-[var(--fg-muted)]">{certificate.expiresAt}</td>
                    <td className="px-5 py-4 text-right">
                      <Button type="button" variant="secondary" size="sm" onClick={() => downloadCertificate(certificate)}>
                        <IconDownload size={15} /> Tải Giấy chứng nhận (PDF)
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        {downloadError ? <p role="alert" className="mt-3 text-sm text-[var(--danger)]">{downloadError}</p> : null}
        <p className="mt-4 text-xs text-[var(--fg-subtle)]">Dữ liệu chứng nhận trên trang là nội dung minh họa.</p>
      </main>
    </div>
  );
}