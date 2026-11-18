"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { usePlayer } from "@/lib/player";
import { Button, Card, UsageBar } from "@/components/ui";
import { AlbumCard, Cover } from "@/components/cover";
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
        <span className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-[var(--surface-hover)] text-[var(--fg-subtle)]">
          <Icon size={18} aria-hidden="true" />
        </span>
      </div>
      <p className="mt-4 text-sm text-[var(--fg-muted)]">{label}</p>
      <p className="kpi-value mt-1">{value}</p>
      {sub ? <p className="mt-1 text-xs text-[var(--fg-subtle)]">{sub}</p> : null}
    </>
  );
  return href ? (
    <Link href={href} className="card-album block">
      {body}
    </Link>
  ) : (
    <Card className="card-album">{body}</Card>
  );
}

export default function OverviewPage() {
  const { user } = useAuth();
  const { playTrack, toggle, isPlaying, track: current } = usePlayer();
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
      // Backend envelopes are {success, data}; /api/team and
      // /api/billing/subscription do not exist yet (404 → rejected).
      if (t.status === "fulfilled") setTracks(t.value?.data ?? []);
      if (p.status === "fulfilled") setPlaylists(p.value?.data ?? []);
      if (tm.status === "fulfilled") setTeam(tm.value?.data ?? []);
      if (s.status === "fulfilled") setSubscription(s.value?.data ?? null);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const published = tracks.filter((t) => ["APPROVED", "PUBLISHED"].includes(t.status?.toUpperCase())).length;
  const pending = tracks.filter((t) => t.status?.toUpperCase() === "PENDING").length;
  const usage = subscription?.usage;
  const storagePct =
    subscription && subscription.storage_limit_bytes
      ? (Number(usage?.storage_used || 0) / subscription.storage_limit_bytes) * 100
      : 0;

  const recent = tracks.slice(0, 10);

  function handlePlay(track, list) {
    if (current?.id === track.id) {
      void toggle();
      return;
    }
    void playTrack(track, list);
  }

  return (
    <>
      {/* Header — surface ấm tĩnh, không gradient */}
      <section className="card-panel relative mb-6 overflow-hidden px-6 py-8 sm:px-8 sm:py-10">
        <div className="relative max-w-2xl">
          <p className="mb-2 text-xs text-[var(--fg-subtle)]">
            {new Intl.DateTimeFormat("vi-VN", { month: "long", year: "numeric", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date())}
          </p>
          <h1 className="text-3xl tracking-normal text-[var(--fg)] sm:text-4xl">
            Tổng quan
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-[var(--fg-muted)] sm:text-base">
            Thư viện, playlist và hoạt động nghe của {user?.business_name?.split(" - ")[0] || "tổ chức"} trong một nơi.
          </p>
        </div>
        <Button
          as={Link}
          href="/app/uploads"
          variant="primary"
          size="md"
          className="relative mt-6"
        >
          <IconUpload size={17} aria-hidden="true" />
          Tải lên bản nhạc
        </Button>
      </section>

      {/* KPI tiles */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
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
          value={subscription?.plan_name || "—"}
          sub={subscription?.status === "active" ? "Đang hoạt động" : "Cần xem lại"}
          href="/app/billing"
        />
      </div>

      {/* Grid bìa bản ghi mới nhất */}
      <section className="mt-8">
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-medium tracking-normal">Nghe gần đây</h2>
            <p className="mt-1 text-sm text-[var(--fg-muted)]">
              {recent.length > 0
                ? `${recent.length} bản ghi được thêm gần đây nhất`
                : "Chưa có bản ghi nào"}
            </p>
          </div>
          <Button as={Link} href="/app/library" variant="ghost" size="sm">
            Xem tất cả
          </Button>
        </div>

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="skeleton h-[280px] w-full rounded-[var(--radius-md)]" />
            ))}
          </div>
        ) : recent.length === 0 ? (
          <div className="rounded-[var(--radius-panel)] bg-[var(--surface)] px-6 py-16 text-center">
            <p className="text-base font-medium">Thư viện còn trống</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-[var(--fg-muted)]">
              Tải lên bản nhạc đầu tiên để bắt đầu.
            </p>
            <Button as={Link} href="/app/uploads" pill size="sm" className="mt-4">
              Tải lên ngay
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {recent.map((t) => (
              <AlbumCard
                key={t.id}
                title={t.title}
                subtitle={t.artist_name || t.artist}
                src={t.thumbnailUrl || t.thumbnail_url}
                size={200}
                onPlay={() => handlePlay(t, recent)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Dung lượng + bước tiếp theo */}
      <div className="mt-8 grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Card panel className="p-5">
          <h2 className="text-base font-medium">Dung lượng lưu trữ</h2>
          <p className="mt-1 text-sm text-[var(--fg-muted)]">
            {usage
              ? `${(Number(usage.storage_used) / 1024 ** 3).toFixed(1)} GB đã dùng`
              : loading ? "Đang tải…" : "Chưa có thông tin dung lượng"}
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
          <Button as={Link} href="/app/billing" variant="secondary" pill size="sm" className="mt-4 w-full">
            Nâng cấp dung lượng
          </Button>
        </Card>

        <Card panel className="p-5">
          <h2 className="text-base font-medium">Các bước tiếp theo</h2>
          <ol className="mt-4 space-y-1">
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
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--surface-hover)] text-xs font-medium text-[var(--fg-subtle)]">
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
    </>
  );
}
