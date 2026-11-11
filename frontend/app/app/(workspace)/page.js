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
      {/* Banner chào — tile lớn bo góc kiểu Spotify */}
      <section className="relative mb-6 overflow-hidden rounded-[var(--radius-panel)] bg-gradient-to-br from-[#1e3c2a] via-[#14251c] to-black px-6 py-8 sm:px-8 sm:py-10">
        <div className="relative z-10 max-w-2xl">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-[#8fe3ab]">Workspace âm thanh</p>
          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Xin chào, {(user?.full_name || user?.display_name)?.split(" ")[0] || "bạn"}
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-white/70 sm:text-base">
            Tập trung toàn bộ thư viện, playlist và hoạt động nghe của tổ chức trong một không gian.
          </p>
        </div>
        <Button
          as={Link}
          href="/app/uploads"
          pill
          className="relative z-10 mt-6 bg-white text-black hover:bg-white/90"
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
            <h2 className="text-xl font-bold tracking-tight">Nghe gần đây</h2>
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
            <p className="text-base font-bold">Thư viện còn trống</p>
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
                subtitle={t.artist}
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
          <Button as={Link} href="/app/billing" variant="secondary" pill size="sm" className="mt-4 w-full">
            Nâng cấp dung lượng
          </Button>
        </Card>

        <Card panel className="p-5">
          <h2 className="text-base font-bold">Các bước tiếp theo</h2>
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
    </>
  );
}
