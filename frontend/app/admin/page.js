"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { loadPendingTracks } from "@/lib/track-library.mjs";
import { Badge, Button, Card, PageHeader } from "@/components/ui";
import {
  IconChart,
  IconCheckCircle,
  IconLibrary,
  IconUsers,
} from "@/components/icons";

function Kpi({ icon: Icon, label, value, sub, href }) {
  const inner = (
    <>
      <span className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-[color-mix(in_srgb,var(--brand-500)_14%,transparent)] text-[var(--brand-400)]">
        <Icon size={18} aria-hidden="true" />
      </span>
      <p className="mt-4 text-sm text-[var(--fg-muted)]">{label}</p>
      <p className="kpi-value mt-1">{value}</p>
      {sub ? <p className="mt-1 text-xs text-[var(--fg-subtle)]">{sub}</p> : null}
    </>
  );
  return href ? (
    <Link href={href} className="card card-pad block transition-colors hover:border-[var(--border-strong)]">
      {inner}
    </Link>
  ) : (
    <Card panel className="p-5">{inner}</Card>
  );
}

export default function AdminOverviewPage() {
  const [pending, setPending] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pendingError, setPendingError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [p, u] = await Promise.allSettled([
        loadPendingTracks(),
        api.get("/api/admin/users"),
      ]);
      if (cancelled) return;
      if (p.status === "fulfilled") setPending(p.value);
      else setPendingError(p.reason?.message || "Không tải được hàng đợi duyệt.");
      if (u.status === "fulfilled") setUsers(u.value);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const orgs = new Set(users.map((u) => u.organization_name).filter(Boolean)).size;

  return (
    <>
      <PageHeader
        title="Tổng quan duyệt"
        subtitle="Theo dõi hàng đợi nội dung và tình trạng người dùng trên toàn hệ thống."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          icon={IconCheckCircle}
          label="Chờ duyệt"
          value={loading || pendingError ? "—" : pending.length}
          sub="Bản ghi cần xử lý"
          href="/admin/review"
        />
        <Kpi
          icon={IconLibrary}
          label="Tổ chức"
          value={loading ? "—" : orgs}
          sub="Khách hàng B2B đang hoạt động"
        />
        <Kpi
          icon={IconUsers}
          label="Người dùng"
          value={loading ? "—" : users.length}
          sub="Trên toàn hệ thống"
          href="/admin/users"
        />
        <Kpi
          icon={IconChart}
          label="Tỷ lệ duyệt"
          value="94,2%"
          sub="Trung bình 30 ngày"
          href="/admin/reports"
        />
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <Card panel>
          <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
            <h2 className="text-base font-bold">Hàng đợi duyệt</h2>
            <Button as={Link} href="/admin/review" variant="ghost" size="sm">
              Mở hàng đợi
            </Button>
          </div>
          {loading ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="skeleton h-12 w-full" />
              ))}
            </div>
          ) : pendingError ? (
            <p role="alert" className="px-5 py-10 text-sm text-[var(--danger)]">{pendingError}</p>
          ) : pending.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-[var(--fg-muted)]">
              Hàng đợi trống — không có bản ghi nào chờ duyệt.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {pending.slice(0, 5).map((t) => (
                <li key={t.id} className="flex items-center gap-3 px-5 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{t.title}</p>
                    <p className="truncate text-xs text-[var(--fg-subtle)]">
                      {t.artist} · {t.organization_name || "—"}
                    </p>
                  </div>
                  <Badge tone="warning">Chờ duyệt</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card panel>
          <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
            <h2 className="text-base font-bold">Tổ chức mới đăng ký</h2>
            <Button as={Link} href="/admin/users" variant="ghost" size="sm">
              Xem tất cả
            </Button>
          </div>
          {loading ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="skeleton h-12 w-full" />
              ))}
            </div>
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {users.slice(0, 5).map((u) => (
                <li key={u.id} className="flex items-center gap-3 px-5 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">
                      {u.organization_name || u.display_name}
                    </p>
                    <p className="truncate text-xs text-[var(--fg-subtle)]">
                      {u.email} · gói {u.plan || "—"}
                    </p>
                  </div>
                  <Badge tone={u.plan === "business" ? "brand" : "neutral"}>
                    {u.plan || "—"}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
