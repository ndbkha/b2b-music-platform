"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatTime, usePlayer } from "@/lib/player";
import { Button, Card, EmptyState, PageHeader } from "@/components/ui";
import {
  IconPause,
  IconPlay,
  IconSearch,
  IconSkipBack,
  IconSkipForward,
  IconShuffle,
  IconVolume,
  IconVolumeMute,
  IconWave,
} from "@/components/icons";

const FALLBACK_COVER = "/dev3/cafe-cover.jpg";

function TrackCover({ track, size = "md" }) {
  return (
    <div
      className={`shrink-0 overflow-hidden rounded-[var(--radius-md)] bg-[var(--surface-hover)] ${
        size === "lg" ? "aspect-square w-full" : size === "sm" ? "h-11 w-11" : "h-14 w-14"
      }`}
    >
      <img
        src={track?.thumbnail_url || FALLBACK_COVER}
        alt=""
        className="h-full w-full object-cover"
        draggable="false"
        onError={(event) => {
          if (!event.currentTarget.src.endsWith(FALLBACK_COVER)) {
            event.currentTarget.src = FALLBACK_COVER;
          }
        }}
      />
    </div>
  );
}

function PlaybackButton({ track, tracks, player, size = "md" }) {
  const isCurrent = player.track?.id === track?.id;
  const isPlaying = isCurrent && player.isPlaying;
  const trackLabel = track?.title || "bài hát";

  function onClick() {
    if (!track) return;
    if (isCurrent) {
      void player.toggle();
    } else {
      void player.playTrack(track, tracks);
    }
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!track || player.loading}
      aria-label={isPlaying ? `Tạm dừng ${trackLabel}` : `Phát ${trackLabel}`}
      className={`flex items-center justify-center rounded-full bg-[var(--brand-500)] text-[var(--fg-inverse)] transition-transform disabled:cursor-wait disabled:opacity-60 active:scale-95 ${
        size === "lg" ? "h-14 w-14" : "h-9 w-9"
      }`}
    >
      {isPlaying ? <IconPause size={size === "lg" ? 23 : 15} /> : <IconPlay size={size === "lg" ? 23 : 15} />}
    </button>
  );
}

export default function PlayerScreen() {
  const { user } = useAuth();
  const player = usePlayer();
  const [tracks, setTracks] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadTracks = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const envelope = await api.get("/api/tracks");
      const list = Array.isArray(envelope) ? envelope : envelope?.data;
      if (!Array.isArray(list)) throw new Error("Danh sách bài hát không hợp lệ.");
      setTracks(list.filter((track) => !track.status || ["PUBLISHED", "APPROVED"].includes(track.status.toUpperCase())));
    } catch (requestError) {
      setTracks([]);
      setError(requestError.message || "Không thể tải thư viện nhạc.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) void loadTracks();
  }, [loadTracks, user]);

  const filteredTracks = useMemo(() => {
    const value = query.trim().toLocaleLowerCase("vi");
    if (!value) return tracks;
    return tracks.filter((track) =>
      `${track.title} ${track.artist_name || track.artist || ""}`.toLocaleLowerCase("vi").includes(value),
    );
  }, [query, tracks]);

  const selected = player.track || filteredTracks[0] || tracks[0];
  const progress = player.duration
    ? Math.min(100, (player.currentTime / player.duration) * 100)
    : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Player"
        subtitle="Tìm một bài hát, chọn Play và xây hàng đợi nghe của bạn."
        action={
          <label className="relative block w-full sm:w-72">
            <span className="sr-only">Tìm kiếm bài hát</span>
            <IconSearch
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--fg-subtle)]"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Tìm bài hát hoặc nghệ sĩ"
              className="input pl-9"
            />
          </label>
        }
      />

      <section className="grid gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)]">
        <Card className="overflow-hidden">
          <div className="grid gap-6 p-5 sm:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)] sm:p-7 xl:grid-cols-1 2xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)]">
            <TrackCover track={selected} size="lg" />
            <div className="flex min-w-0 flex-col justify-end">
              <p className="text-xs text-[var(--fg-subtle)]">
                {player.isPlaying ? "Đang phát" : "Sẵn sàng phát"}
              </p>
              <h2 className="mt-3 truncate text-3xl tracking-normal">
                {selected?.title || "Chọn một bài hát"}
              </h2>
              <p className="mt-1 truncate text-sm text-[var(--fg-muted)]">
                {selected?.artist_name || selected?.artist || "Thư viện của bạn"}
              </p>
              <div className="mt-8">
                <input
                  type="range"
                  min="0"
                  max={player.duration || 1}
                  step="0.1"
                  value={Math.min(player.currentTime, player.duration || 1)}
                  disabled={!player.duration}
                  onChange={(event) => player.seek(Number(event.target.value))}
                  aria-label="Tiến trình bài hát"
                  className="h-1 w-full cursor-pointer appearance-none rounded-full accent-[var(--brand-500)]"
                  style={{
                    background: `linear-gradient(to right, var(--brand-500) ${progress}%, var(--surface-hover) ${progress}%)`,
                  }}
                />
                <div className="mt-2 flex justify-between text-xs tabular text-[var(--fg-subtle)]">
                  <span>{formatTime(player.currentTime)}</span>
                  <span>{formatTime(player.duration)}</span>
                </div>
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => player.setShuffle(!player.shuffle)}
                  aria-label="Phát ngẫu nhiên"
                  aria-pressed={player.shuffle}
                  className={`flex h-9 w-9 items-center justify-center rounded-full ${
                    player.shuffle ? "text-[var(--brand-400)]" : "text-[var(--fg-subtle)]"
                  } hover:bg-[var(--surface-hover)]`}
                >
                  <IconShuffle size={17} />
                </button>
                <button
                  type="button"
                  onClick={player.prev}
                  disabled={!player.track}
                  aria-label="Bài trước"
                  className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--fg-muted)] hover:bg-[var(--surface-hover)] disabled:opacity-40"
                >
                  <IconSkipBack size={18} />
                </button>
                <PlaybackButton track={selected} tracks={tracks} player={player} size="lg" />
                <button
                  type="button"
                  onClick={player.next}
                  disabled={!player.track}
                  aria-label="Bài tiếp theo"
                  className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--fg-muted)] hover:bg-[var(--surface-hover)] disabled:opacity-40"
                >
                  <IconSkipForward size={18} />
                </button>
                <div className="ml-auto hidden items-center gap-2 sm:flex">
                  {player.muted ? <IconVolumeMute size={16} /> : <IconVolume size={16} />}
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={player.muted ? 0 : player.volume}
                    onChange={(event) => {
                      player.setVolume(Number(event.target.value));
                      player.setMuted(false);
                    }}
                    aria-label="Âm lượng"
                    className="w-20 accent-[var(--brand-500)]"
                  />
                </div>
              </div>
              {player.error ? <p className="mt-4 text-xs text-[var(--danger)]">{player.error}</p> : null}
            </div>
          </div>
        </Card>

        <Card>
          <div className="border-b border-[var(--border)] px-5 py-4">
            <h2 className="font-medium">Đang chờ phát</h2>
            <p className="mt-1 text-sm text-[var(--fg-muted)]">
              {player.queue.length || filteredTracks.length} bài trong hàng đợi
            </p>
          </div>
          <div className="max-h-[390px] overflow-y-auto p-2">
            {(player.queue.length ? player.queue : filteredTracks).slice(0, 8).map((track) => {
              const current = player.track?.id === track.id;
              return (
                <button
                  type="button"
                  key={track.id}
                  onClick={() => (current ? void player.toggle() : void player.playTrack(track, tracks))}
                  className={`flex w-full items-center gap-3 rounded-[var(--radius-md)] p-2 text-left transition-colors ${
                    current ? "bg-[color-mix(in_srgb,var(--brand-500)_12%,transparent)]" : "hover:bg-[var(--surface-hover)]"
                  }`}
                >
                  <TrackCover track={track} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{track.title}</span>
                    <span className="block truncate text-xs text-[var(--fg-subtle)]">{track.artist_name || track.artist || "Chưa có nghệ sĩ"}</span>
                  </span>
                  <span className={current ? "text-[var(--brand-400)]" : "text-[var(--fg-subtle)]"}>
                    {current && player.isPlaying ? <IconPause size={15} /> : <IconPlay size={15} />}
                  </span>
                </button>
              );
            })}
            {!loading && !filteredTracks.length ? (
              <EmptyState
                icon={IconWave}
                title="Chưa có bài hát"
                description={error || "Thư viện hiện chưa có bài hát để phát."}
              />
            ) : null}
            {loading ? <div className="skeleton m-2 h-16" /> : null}
          </div>
        </Card>
      </section>

      <Card>
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
          <div>
            <h2 className="font-medium">Thư viện đề xuất</h2>
            <p className="mt-1 text-sm text-[var(--fg-muted)]">Chọn bài hát để bắt đầu nghe.</p>
          </div>
          <Button variant="ghost" size="sm" onClick={loadTracks}>Làm mới</Button>
        </div>
        <div className="grid gap-2 p-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredTracks.slice(0, 6).map((track) => (
            <div key={track.id} className="flex items-center gap-3 rounded-[var(--radius-md)] p-2 hover:bg-[var(--surface-hover)]">
              <TrackCover track={track} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{track.title}</p>
                <p className="truncate text-xs text-[var(--fg-subtle)]">{track.artist_name || track.artist || "Chưa có nghệ sĩ"}</p>
              </div>
              <PlaybackButton track={track} tracks={tracks} player={player} />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
