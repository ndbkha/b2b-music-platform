"use client";

import { useCallback, useEffect, useState } from "react";
import { loadPendingTracks, reviewTrack } from "@/lib/track-library.mjs";
import { Button, Card, EmptyState, PageHeader } from "@/components/ui";
import {
  IconAlert,
  IconCheck,
  IconCheckCircle,
  IconPlay,
  IconX,
} from "@/components/icons";
import { formatTime, usePlayer } from "@/lib/player";

export default function ReviewPage() {
  const [pending, setPending] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const { playTrack } = usePlayer();

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    setLoadFailed(false);
    try {
      setPending(await loadPendingTracks());
    } catch (err) {
      setLoadFailed(true);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function decide(track, status, rejectionReason) {
    setBusyId(track.id);
    setError(null);
    try {
      await reviewTrack(track.id, status, rejectionReason);
      setPending((prev) => prev.filter((t) => t.id !== track.id));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  function reject(track) {
    const reason = window.prompt(
      `Lý do từ chối "${track.title}" (gửi cho ${track.uploaded_by_name || "người tải lên"}):`,
    );
    if (reason === null) return;
    decide(track, "rejected", reason);
  }

  return (
    <>
      <PageHeader
        title="Duyệt nội dung"
        subtitle="Kiểm tra metadata và chất lượng âm thanh trước khi bản ghi vào thư viện chung."
        action={<Button onClick={load} disabled={loading}>Làm mới</Button>}
      />

      {error ? (
        <div role="alert" className="mb-5 flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[color-mix(in_srgb,var(--danger)_40%,transparent)] bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] p-3 text-sm text-[var(--danger)]">
          <IconAlert size={18} className="mt-px shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      <Card panel>
        {loading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="skeleton h-16 w-full" />
            ))}
          </div>
        ) : loadFailed ? (
          <p className="p-5 text-sm text-[var(--fg-muted)]">Không tải được hàng đợi. Nhấn Làm mới để thử lại.</p>
        ) : pending.length === 0 ? (
          <EmptyState
            icon={IconCheckCircle}
            title="Hàng đợi trống"
            description="Đã xử lý hết bản ghi chờ duyệt. Bản ghi mới sẽ xuất hiện ở đây."
          />
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {pending.map((t) => (
              <li key={t.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={() => playTrack(t, pending)}
                  aria-label={`Nghe thử ${t.title}`}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[color-mix(in_srgb,var(--brand-500)_16%,transparent)] text-[var(--brand-400)] transition-colors hover:bg-[color-mix(in_srgb,var(--brand-500)_26%,transparent)]"
                >
                  <IconPlay size={17} aria-hidden="true" />
                </button>

                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{t.title}</p>
                  <p className="mt-0.5 truncate text-sm text-[var(--fg-muted)]">{t.artist}</p>
                  <p className="mt-0.5 truncate text-xs text-[var(--fg-subtle)]">
                    {t.organization_name || "—"} · tải lên bởi {t.uploaded_by_name || "—"} ·{" "}
                    {t.duration_seconds ? formatTime(t.duration_seconds) : "chưa đo"} ·{" "}
                    {new Date(t.created_at).toLocaleDateString("vi-VN")}
                  </p>
                </div>

                <div className="flex shrink-0 gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={busyId === t.id}
                    onClick={() => reject(t)}
                  >
                    <IconX size={16} aria-hidden="true" />
                    Từ chối
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={busyId === t.id}
                    onClick={() => decide(t, "published")}
                  >
                    <IconCheck size={16} aria-hidden="true" />
                    Duyệt
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
