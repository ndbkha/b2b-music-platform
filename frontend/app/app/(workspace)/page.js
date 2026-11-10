"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Button, Card, PageHeader, UsageBar } from "@/components/ui";
import TrackTable from "@/components/track-table";
import {
  IconChart,
  IconLibrary,
  IconPlaylist,
  IconUpload,
  IconUsers,
} from "@/components/icons";

function KpiCard({ icon: Icon, label, value, sub, href }) {
  const body = (
    <>
      <div className="flex items-start justify-between">
        <span className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-[color-mix(in_srgb,var(--brand-500)_14%,transparent)] text-[var(--brand-400)]">
          <Icon size={18} aria-hidden="true" />
        </span>
      </div>
      <p className="mt-4 text-sm text-[var(--fg-muted)]">{label}</p>
      <p className="kpi-value mt-1">{value}</p>
      {sub ? <p className="mt-1 text-xs text-[var(--fg-subtle)]">{sub}</p> : null}
    </>
  );
  return href ? (
    <Link href={href} className="card card-pad block transition-colors hover:border-[var(--border-strong)]">
      {body}
    </Link>
  ) : (
    <Card className="card-pad">{body}</Card>
  );
}

export default function OverviewPage() {
  const { user } = useAuth();
  const [tracks, setTracks] = useState([]);
  const [playlists, setPlaylists] = useState([]);
  const [team, setTeam] = useState([]);
  const [subscription, setSubscription] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const results = await Promise.allSettled([
        api.get("/api/tracks"),
        api.get("/api/playlists"),
        api.get("/api/team"),
        api.get("/api/billing/subscription"),
      ]);
      if (cancelled) return;
      const [t, p, tm, s] = results;
      if (t.status === "fulfilled") setTracks(t.value);
      if (p.status === "fulfilled") setPlaylists(p.value);
      if (tm.status === "fulfilled") setTeam(tm.value);
      if (s.status === "fulfilled") setSubscription(s.value);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const published = tracks.filter((t) => t.status === "published").length;
  const pending = tracks.filter((t) => t.status === "pending").length;
  const usage = subscription?.usage;
  const storagePct =
    subscription && subscription.storage_limit_bytes
      ? (Number(usage?.storage_used || 0) / subscription.storage_limit_bytes) * 100
      : 0;

  return (
    <>
      <PageHeader
        title={`Xin chào, ${user?.display_name?.split(" ")[0] || "bạn"}`}
        subtitle="Tổng quan hoạt động nhạc trong tổ chức của bạn trong 30 ngày gần nhất."
        action={
          <Button as={Link} href="/app/uploads">
            <IconUpload size={17} aria-hidden="true" />
            Tải lên bản nhạc
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          icon={IconLibrary}
          label="Bản ghi đã duyệt"
          value={loading ? "—" : published}
          sub={pending > 0 ? `${pending} đang chờ duyệt` : "Không còn bản ghi chờ duyệt"}
          href="/app/library"
        />
        <KpiCard
          icon={IconPlaylist}
          label="Playlist"
          value={loading ? "—" : playlists.length}
          sub="Tạo và chia sẻ theo kênh"
          href="/app/playlists"
        />
        <KpiCard
          icon={IconUsers}
          label="Thành viên"
          value={loading ? "—" : `${team.length}/${subscription?.member_limit ?? "—"}`}
          sub="Trong gói hiện tại"
          href="/app/team"
        />
        <KpiCard
          icon={IconChart}
          label="Gói dịch vụ"
          value={subscription?.plan_name || (loading ? "—" : "—")}
          sub={subscription?.status === "active" ? "Đang hoạt động" : "Cần xem lại"}
          href="/app/billing"
        />
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <Card>
          <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
            <div>
              <h2 className="text-base font-bold">Bản ghi mới nhất</h2>
              <p className="mt-0.5 text-sm text-[var(--fg-muted)]">
                10 bản ghi được thêm gần đây nhất
              </p>
            </div>
            <Button as={Link} href="/app/library" variant="ghost" size="sm">
              Xem tất cả
            </Button>
          </div>
          <TrackTable
            tracks={tracks.slice(0, 10)}
            loading={loading}
            showStatus
            emptyTitle="Thư viện còn trống"
            emptyDescription="Tải lên bản nhạc đầu tiên để bắt đầu."
            emptyAction={
              <Button as={Link} href="/app/uploads" size="sm">
                Tải lên ngay
              </Button>
            }
          />
        </Card>

        <div className="space-y-5">
          <Card className="card-pad">
            <h2 className="text-base font-bold">Dung lượng lưu trữ</h2>
            <p className="mt-1 text-sm text-[var(--fg-muted)]">
              {usage
                ? `${(Number(usage.storage_used) / 1024 ** 3).toFixed(1)} GB đã dùng`
                : "Đang tải…"}
            </p>
            <div className="mt-4">
              <UsageBar
                value={storagePct}
                tone={storagePct > 90 ? "danger" : storagePct > 70 ? "warning" : "brand"}
                label="Dung lượng lưu trữ đã dùng"
              />
            </div>
            <p className="mt-2 text-xs text-[var(--fg-subtle)]">
              {subscription
                ? `Hạn mức gói ${subscription.plan_name}: ${(subscription.storage_limit_bytes / 1024 ** 4).toFixed(0)} TB`
                : "Chưa có thông tin gói"}
            </p>
            <Button as={Link} href="/app/billing" variant="secondary" size="sm" className="mt-4 w-full">
              Nâng cấp dung lượng
            </Button>
          </Card>

          <Card className="card-pad">
            <h2 className="text-base font-bold">Các bước tiếp theo</h2>
            <ol className="mt-4 space-y-3">
              {[
                ["Tải lên thư viện", "Thêm MP3/WAV/M4A để đồng nghiệp bắt đầu nghe", "/app/uploads"],
                ["Mời đồng nghiệp", "Chia sẻ thư viện với toàn bộ tổ chức", "/app/team"],
                ["Tạo playlist đầu tiên", "Gom bản nhạc theo kênh hoặc không gian", "/app/playlists"],
              ].map(([title, desc, href], i) => (
                <li key={title}>
                  <Link
                    href={href}
                    className="flex items-start gap-3 rounded-[var(--radius-md)] p-2 transition-colors hover:bg-[var(--surface-hover)]"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--brand-500)_16%,transparent)] text-xs font-bold text-[var(--brand-400)]">
                      {i + 1}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold">{title}</span>
                      <span className="block text-xs text-[var(--fg-subtle)]">{desc}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    </>
  );
}
