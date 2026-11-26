"use client";

import { usePlayer, formatTime } from "@/lib/player";
import { usePathname } from "next/navigation";
import { Cover } from "@/components/cover";
import {
  IconPause,
  IconPlay,
  IconSkipBack,
  IconSkipForward,
  IconVolume,
  IconVolumeMute,
  IconWave,
  IconX,
} from "./icons";

export default function PlayerBar() {
  const p = usePlayer();
  const pathname = usePathname();
  const { track } = p;
  if (!track || pathname === "/player") return null;

  const pct = p.duration ? (p.currentTime / p.duration) * 100 : 0;

  return (
    <footer
      data-web-player
      onContextMenu={(event) => event.preventDefault()}
      aria-busy={p.loading}
      role="region"
      aria-label="Bố cục trình phát nhạc"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border)] bg-[var(--surface)] px-2 pb-2 pt-2"
      style={{ height: "var(--player-h)" }}
    >
      <div className="flex h-full items-center gap-3 rounded-[var(--radius-panel)] bg-[var(--surface)] px-3 sm:px-4">
        {/* Cột trái — bài đang phát */}
        <div className="flex w-1/4 min-w-0 items-center gap-3">
          <Cover
            src={track.thumbnailUrl || track.thumbnail_url}
            title={track.title}
            size={56}
            rounded="md"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-semibold text-[var(--fg)]">{track.title}</p>
            <p
              className="truncate text-xs text-[var(--fg-subtle)]"
              title={p.error || track.artist}
              role={p.error ? "alert" : "status"}
            >
              {p.error ||
                (p.loading
                  ? "Đang tải âm thanh…"
                  : p.tracking === "retry"
                    ? "Chưa gửi được lượt nghe; sẽ thử lại."
                    : p.tracking === "recorded"
                      ? "Đã ghi nhận lượt nghe"
                      : p.tracking === "capped"
                        ? "Đã đạt giới hạn lượt nghe hôm nay"
                        : track.artist)}
            </p>
          </div>
          <button
            type="button"
            aria-label="Yêu thích"
            className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--fg-subtle)] transition-colors hover:text-[var(--fg)] sm:flex"
          >
            <IconWave size={16} aria-hidden="true" />
          </button>
        </div>

        {/* Cột giữa — điều khiển + thanh tiến trình */}
        <div className="flex flex-1 flex-col items-center gap-1">
          <div className="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={p.prev}
              disabled={p.queueIndex <= 0}
              aria-label="Bản trước"
              className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--fg-muted)] transition-colors hover:text-[var(--fg)] disabled:opacity-40"
            >
              <IconSkipBack size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={p.toggle}
              aria-label={p.isPlaying ? "Tạm dừng" : "Phát"}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--fg)] text-[var(--fg-inverse)] transition-transform duration-[var(--dur-fast)] active:scale-95"
            >
              {p.isPlaying ? <IconPause size={17} aria-hidden="true" /> : <IconPlay size={17} aria-hidden="true" />}
            </button>
            <button
              type="button"
              onClick={p.next}
              disabled={p.queueIndex >= p.queue.length - 1}
              aria-label="Bản tiếp theo"
              className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--fg-muted)] transition-colors hover:text-[var(--fg)] disabled:opacity-40"
            >
              <IconSkipForward size={16} aria-hidden="true" />
            </button>
          </div>
          <div className="flex w-full max-w-xl items-center gap-2 text-[11px] tabular text-[var(--fg-subtle)]">
            <span className="w-9 text-right">{formatTime(p.currentTime)}</span>
            <input
              type="range"
              min={0}
              max={p.duration || 1}
              step={0.1}
              value={Math.min(p.currentTime, p.duration || 1)}
              disabled={!p.duration}
              onChange={(e) => p.seek(Number(e.target.value))}
              aria-label="Thanh tua bản nhạc"
              className="h-1 flex-1 cursor-pointer appearance-none rounded-full bg-[var(--surface-hover)] accent-[var(--fg)]"
              style={{
                background: `linear-gradient(to right, var(--fg) ${pct}%, var(--surface-hover) ${pct}%)`,
              }}
            />
            <span className="w-9">{formatTime(p.duration)}</span>
          </div>
        </div>

        {/* Cột phải — âm lượng */}
        <div className="flex w-1/4 shrink-0 items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => p.setMuted((m) => !m)}
            aria-label={p.muted ? "Bật âm lượng" : "Tắt âm lượng"}
            className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--fg-subtle)] transition-colors hover:text-[var(--fg)]"
          >
            {p.muted || p.volume === 0 ? (
              <IconVolumeMute size={16} aria-hidden="true" />
            ) : (
              <IconVolume size={16} aria-hidden="true" />
            )}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={p.muted ? 0 : p.volume}
            onChange={(e) => {
              p.setVolume(Number(e.target.value));
              p.setMuted(false);
            }}
            aria-label="Âm lượng"
            className="hidden h-1 w-24 cursor-pointer appearance-none rounded-full accent-[var(--fg)] sm:block"
          />
          <button
            type="button"
            onClick={p.stop}
            aria-label="Đóng trình phát"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--fg-subtle)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--fg)]"
          >
            <IconX size={15} aria-hidden="true" />
          </button>
        </div>
      </div>
    </footer>
  );
}
