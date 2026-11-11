"use client";

import { useState } from "react";
import { IconPause, IconPlay, IconTrash, IconWave } from "./icons";
import { TrackStatusBadge, EmptyState } from "./ui";
import { Cover } from "@/components/cover";
import { formatTime, usePlayer } from "@/lib/player";

function formatSize(bytes) {
  if (!bytes) return "—";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let i = 0;
  while (value >= 1024 && i < units.length - 1) {
    value /= 1024;
    i += 1;
  }
  return `${value.toFixed(value >= 10 || i === 0 ? 0 : 1)} ${units[i]}`;
}

/**
 * TrackTable — bảng dữ liệu nhạc.
 * Trên viewport hẹp (<sm) chuyển sang dạng card để tránh tràn ngang.
 */
export default function TrackTable({
  tracks = [],
  loading = false,
  showStatus = false,
  onDelete,
  emptyTitle = "Chưa có bản ghi nào",
  emptyDescription = "Upload bản nhạc đầu tiên để thư viện của bạn bắt đầu hoạt động.",
  emptyAction,
  caption,
}) {
  const { playTrack, toggle, isPlaying, track: current } = usePlayer();
  const [selected, setSelected] = useState([]);

  const isCurrent = (t) => current?.id === t.id;
  function handlePlayback(track, list) {
    if (isCurrent(track)) {
      if (isPlaying) {
        void toggle();
        return;
      }
      void toggle();
      return;
    }
    void playTrack(track, list);
  }
  const allSelected = tracks.length > 0 && selected.length === tracks.length;

  function toggleAll() {
    setSelected(allSelected ? [] : tracks.map((t) => t.id));
  }

  function toggleOne(id) {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  if (loading) {
    return (
      <div className="space-y-2 p-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="skeleton h-12 w-full" />
        ))}
      </div>
    );
  }

  if (tracks.length === 0) {
    return <EmptyState icon={IconWave} title={emptyTitle} description={emptyDescription} action={emptyAction} />;
  }

  return (
    <>
      {/* Bảng (desktop) */}
      <div className="hidden overflow-x-auto sm:block">
        <table className="w-full text-sm">
          {caption ? <caption className="sr-only">{caption}</caption> : null}
          <thead>
            <tr className="border-b border-[var(--border)] text-left text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
              <th scope="col" className="w-10 px-4 py-3">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleAll}
                  aria-label="Chọn tất cả bản ghi"
                  className="h-4 w-4 cursor-pointer rounded border-[var(--border-strong)] accent-[var(--brand-500)]"
                />
              </th>
              <th scope="col" className="px-2 py-3">#</th>
              <th scope="col" className="px-2 py-3">Tiêu đề</th>
              <th scope="col" className="px-2 py-3">Nghệ sĩ</th>
              {showStatus ? (
                <th scope="col" className="px-2 py-3 whitespace-nowrap">Trạng thái</th>
              ) : null}
              <th scope="col" className="px-2 py-3 text-right">Thời lượng</th>
              <th scope="col" className="px-2 py-3 text-right">Dung lượng</th>
              <th scope="col" className="w-12 px-4 py-3">
                <span className="sr-only">Hành động</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {tracks.map((t, i) => (
              <tr
                key={t.id}
                className="border-b border-[var(--border)] transition-colors last:border-0 hover:bg-[var(--surface-hover)]"
              >
                <td className="px-4 py-2.5">
                  <input
                    type="checkbox"
                    checked={selected.includes(t.id)}
                    onChange={() => toggleOne(t.id)}
                    aria-label={`Chọn ${t.title}`}
                    className="h-4 w-4 cursor-pointer rounded border-[var(--border-strong)] accent-[var(--brand-500)]"
                  />
                </td>
                <td className="px-2 py-2.5">
                  <button
                    type="button"
                    onClick={() => handlePlayback(t, tracks)}
                    aria-label={`Phát ${t.title}`}
                    className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
                      isCurrent(t) && isPlaying
                        ? "bg-[var(--brand-500)] text-white"
                        : "text-[var(--fg-subtle)] hover:bg-[var(--surface-hover)] hover:text-[var(--fg)]"
                    }`}
                  >
                    {isCurrent(t) && isPlaying ? (
                      <IconPause size={13} aria-hidden="true" />
                    ) : (
                      <IconPlay size={13} aria-hidden="true" />
                    )}
                  </button>
                </td>
                <td className="max-w-[240px] px-2 py-2.5">
                  <div className="flex items-center gap-3">
                    <Cover src={t.thumbnailUrl || t.thumbnail_url} title={t.title} size={40} rounded="sm" />
                    <div className="min-w-0">
                      <p className={`truncate font-semibold ${isCurrent(t) ? "text-[var(--brand-400)]" : ""}`}>
                        {t.title}
                      </p>
                      {t.uploaded_by_name ? (
                        <p className="truncate text-xs text-[var(--fg-subtle)]">bởi {t.uploaded_by_name}</p>
                      ) : null}
                    </div>
                  </div>
                </td>
                <td className="max-w-[180px] truncate px-2 py-2.5 text-[var(--fg-muted)]">{t.artist}</td>
                {showStatus ? (
                  <td className="whitespace-nowrap px-2 py-2.5">
                    <TrackStatusBadge status={t.status} />
                  </td>
                ) : null}
                <td className="px-2 py-2.5 text-right tabular text-[var(--fg-muted)]">
                  {t.duration_seconds ? formatTime(t.duration_seconds) : "—"}
                </td>
                <td className="px-2 py-2.5 text-right tabular text-[var(--fg-subtle)]">
                  {formatSize(t.file_size_bytes)}
                </td>
                <td className="px-4 py-2.5 text-right">
                  {onDelete ? (
                    <button
                      type="button"
                      onClick={() => onDelete(t)}
                      aria-label={`Xoá ${t.title}`}
                      className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] text-[var(--fg-subtle)] transition-colors hover:bg-[color-mix(in_srgb,var(--danger)_12%,transparent)] hover:text-[var(--danger)]"
                    >
                      <IconTrash size={15} aria-hidden="true" />
                    </button>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Card (mobile) */}
      <ul className="divide-y divide-[var(--border)] sm:hidden">
        {tracks.map((t) => (
          <li key={t.id} className="flex items-center gap-3 p-3">
            <button
              type="button"
              onClick={() => handlePlayback(t, tracks)}
              aria-label={`Phát ${t.title}`}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[color-mix(in_srgb,var(--brand-500)_16%,transparent)] text-[var(--brand-400)]"
            >
              {isCurrent(t) && isPlaying ? (
                <IconPause size={15} aria-hidden="true" />
              ) : (
                <IconPlay size={15} aria-hidden="true" />
              )}
            </button>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{t.title}</p>
              <p className="truncate text-xs text-[var(--fg-subtle)]">
                {t.artist} · {formatSize(t.file_size_bytes)}
              </p>
            </div>
            <Cover src={t.thumbnailUrl || t.thumbnail_url} title={t.title} size={40} rounded="sm" />
            {showStatus ? <TrackStatusBadge status={t.status} /> : null}
            {onDelete ? (
              <button
                type="button"
                onClick={() => onDelete(t)}
                aria-label={`Xoá ${t.title}`}
                className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] text-[var(--fg-subtle)]"
              >
                <IconTrash size={15} aria-hidden="true" />
              </button>
            ) : null}
          </li>
        ))}
      </ul>

      {selected.length > 0 ? (
        <div className="sticky bottom-0 flex items-center justify-between gap-3 border-t border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm">
          <span className="text-[var(--fg-muted)]">
            Đã chọn <strong className="text-[var(--fg)]">{selected.length}</strong> bản ghi
          </span>
          <button
            type="button"
            onClick={() => setSelected([])}
            className="font-semibold text-[var(--brand-400)] hover:underline"
          >
            Bỏ chọn
          </button>
        </div>
      ) : null}
    </>
  );
}
