"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { Badge, Button, Card, Skeleton } from "@/components/ui";
import { IconAlert, IconCheckCircle, IconLogo, IconShield } from "@/components/icons";

/* Trang công khai (không cần đăng nhập), mở từ mã QR in trên Giấy chứng nhận PDF. */

const STATUS = {
  ACTIVE: {
    tone: "success",
    badge: "Đang hiệu lực",
    title: "Giấy chứng nhận hợp lệ",
    description: "Giấy chứng nhận do B2B Music cấp và đang trong thời hạn sử dụng.",
  },
  PENDING: {
    tone: "warning",
    badge: "Chưa đến ngày hiệu lực",
    title: "Giấy chứng nhận hợp lệ, chưa có hiệu lực",
    description: "Giấy chứng nhận do B2B Music cấp nhưng chưa đến ngày bắt đầu sử dụng.",
  },
  REVOKED: {
    tone: "danger",
    badge: "Đã bị thu hồi",
    title: "Giấy chứng nhận đã bị thu hồi",
    description: "B2B Music đã thu hồi giấy chứng nhận này. Giấy không còn giá trị sử dụng.",
  },
  EXPIRED: {
    tone: "danger",
    badge: "Đã hết hạn",
    title: "Giấy chứng nhận đã hết hạn",
    description: "Giấy chứng nhận do B2B Music cấp nhưng đã hết thời hạn sử dụng.",
  },
};

const dateFormatter = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});
const dateTimeFormatter = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  dateStyle: "short",
  timeStyle: "short",
});

function formatDate(value, formatter = dateFormatter) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? formatter.format(date) : "—";
}

function Detail({ label, children }) {
  return (
    <div className="grid gap-1 py-3 sm:grid-cols-[160px_minmax(0,1fr)] sm:gap-4">
      <dt className="text-sm text-[var(--fg-subtle)]">{label}</dt>
      <dd className="min-w-0 break-words text-sm font-semibold">{children}</dd>
    </div>
  );
}

function VerifyResult() {
  const params = useParams();
  const searchParams = useSearchParams();
  const code = String(params?.code || "");
  const sig = searchParams.get("sig") || "";
  const [state, setState] = useState({ phase: "loading" });

  const load = useCallback(async () => {
    setState({ phase: "loading" });
    try {
      const payload = await api.get(
        `/api/certificates/verify/${encodeURIComponent(code)}?sig=${encodeURIComponent(sig)}`,
        { auth: false },
      );
      setState({ phase: "valid", certificate: payload.data });
    } catch (err) {
      setState({ phase: err.status === 404 ? "invalid" : "error", message: err.message });
    }
  }, [code, sig]);

  useEffect(() => {
    load();
  }, [load]);

  if (state.phase === "loading") {
    return (
      <Card panel className="space-y-4 p-6" aria-busy="true" aria-label="Đang xác minh">
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-40 w-full" />
      </Card>
    );
  }

  if (state.phase === "invalid") {
    return (
      <Card panel className="p-6">
        <div className="flex items-start gap-3">
          <IconAlert size={28} className="mt-0.5 shrink-0 text-[var(--danger)]" aria-hidden="true" />
          <div className="min-w-0">
            <h1 className="text-xl font-medium">Không xác minh được giấy chứng nhận</h1>
            <p className="mt-2 text-sm leading-relaxed text-[var(--fg-muted)]">
              Mã <span className="font-mono">{code || "—"}</span> không tồn tại hoặc liên kết xác minh không đúng. Hãy quét lại
              mã QR trên giấy. Nếu vẫn báo lỗi, giấy chứng nhận này có thể không do B2B Music cấp.
            </p>
          </div>
        </div>
      </Card>
    );
  }

  if (state.phase === "error") {
    return (
      <Card panel className="p-6">
        <p role="alert" className="flex items-center gap-2 text-sm text-[var(--danger)]">
          <IconAlert size={16} aria-hidden="true" />
          Không kết nối được máy chủ xác minh ({state.message}).
        </p>
        <Button type="button" variant="secondary" size="sm" className="mt-4" onClick={load}>
          Thử lại
        </Button>
      </Card>
    );
  }

  const { certificate } = state;
  const status = STATUS[certificate.status] || STATUS.EXPIRED;

  return (
    <Card panel className="p-6">
      <div className="flex items-start gap-3">
        {certificate.status === "ACTIVE" ? (
          <IconCheckCircle size={28} className="mt-0.5 shrink-0 text-[var(--success)]" aria-hidden="true" />
        ) : (
          <IconAlert
            size={28}
            className={`mt-0.5 shrink-0 ${status.tone === "danger" ? "text-[var(--danger)]" : "text-[var(--warning)]"}`}
            aria-hidden="true"
          />
        )}
        <div className="min-w-0">
          <h1 className="text-xl font-medium">{status.title}</h1>
          <p className="mt-1 text-sm text-[var(--fg-muted)]">{status.description}</p>
          <Badge tone={status.tone} className="mt-3">
            {status.badge}
          </Badge>
        </div>
      </div>

      <dl className="mt-6 divide-y divide-[var(--border)] border-y border-[var(--border)]">
        <Detail label="Số chứng nhận">
          <span className="font-mono">{certificate.certificate_code}</span>
        </Detail>
        <Detail label="Đơn vị kinh doanh">{certificate.business_name}</Detail>
        <Detail label="Phạm vi">{certificate.area_m2 ? `${certificate.area_m2} m² · ${certificate.track_count} bài trong gói` : certificate.track_title}</Detail>
        <Detail label="Nghệ sĩ">{certificate.artist_name}</Detail>
        <Detail label="Địa điểm đăng ký">{certificate.locations?.length?certificate.locations.map((site,index)=><p key={index}>{site.address} · {site.area_m2} m²</p>):certificate.business_address||"Xem địa chỉ trên giấy phép"}</Detail>
        <Detail label="Phạm vi cấp phép">Chỉ tác phẩm thuộc danh mục ủy quyền, được phát trực tiếp qua MusicB2B Web Player tại đúng địa chỉ trên giấy phép. Không bao gồm YouTube, Spotify hoặc nguồn ngoài hệ thống. <Link href="/catalog" className="underline">Danh mục ủy quyền công khai</Link></Detail>
        <Detail label="Gói bản quyền">{certificate.package_name}</Detail>
        <Detail label="Thời hạn sử dụng">
          <span className="tabular">
            {formatDate(certificate.valid_from)} – {formatDate(certificate.valid_until)}
          </span>
        </Detail>
        <Detail label="Ngày cấp">
          <span className="tabular">{formatDate(certificate.issued_at)}</span>
        </Detail>
        {certificate.revoked_at ? (
          <Detail label="Ngày thu hồi">
            <span className="tabular text-[var(--danger)]">{formatDate(certificate.revoked_at)}</span>
          </Detail>
        ) : null}
      </dl>

      <p className="mt-5 flex items-start gap-2 text-xs leading-relaxed text-[var(--fg-subtle)]">
        <IconShield size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
        <span>
          Thông tin trên lấy trực tiếp từ hệ thống B2B Music. Nếu nội dung in trên giấy khác với trang này (tên đơn vị, bản
          nhạc, thời hạn…), giấy chứng nhận đã bị chỉnh sửa. Kiểm tra lúc {formatDate(certificate.checked_at, dateTimeFormatter)}.
        </span>
      </p>
    </Card>
  );
}

export default function VerifyCertificatePage() {
  return (
    <div className="min-h-[100svh] bg-[var(--bg)] text-[var(--fg)]">
      <main className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6 sm:py-14">
        <Link href="/" aria-label="B2B Music - Trang chủ" className="mb-8 inline-flex items-center gap-2.5">
          <IconLogo size={28} />
          <span className="text-[15px] font-medium">B2B Music</span>
        </Link>
        <p className="mb-3 text-xs text-[var(--fg-subtle)]">
          Xác minh giấy chứng nhận bản quyền
        </p>
        <Suspense fallback={<Skeleton className="h-64 w-full" />}>
          <VerifyResult />
        </Suspense>
      </main>
    </div>
  );
}
