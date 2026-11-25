"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { loadLibraryTracks } from "@/lib/track-library.mjs";
import { Button, Card, PageHeader, Tabs } from "@/components/ui";
import TrackTable from "@/components/track-table";
import { IconSearch, IconUpload } from "@/components/icons";

const TABS = [
  { value: "all", label: "Tất cả" },
  { value: "published", label: "Đã duyệt" },
  { value: "pending", label: "Chờ duyệt" },
  { value: "rejected", label: "Từ chối" },
];

export default function LibraryPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState("all");
  const [query, setQuery] = useState("");
  const [tracks, setTracks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError("");
    try {
      setTracks(await loadLibraryTracks({ role: user.role, status: tab, search: query }));
    } catch (err) {
      setError(err.message || "Không tải được thư viện nhạc.");
      setTracks([]);
    } finally {
      setLoading(false);
    }
  }, [tab, query, user]);

  useEffect(() => {
    const t = setTimeout(load, query ? 250 : 0);
    return () => clearTimeout(t);
  }, [load, query]);

  async function handleDelete(track) {
    if (!window.confirm(`Xoá "${track.title}"? Hành động này không thể hoàn tác.`)) return;
    try {
      await api.delete(`/api/tracks/${track.id}`);
      setTracks((prev) => prev.filter((t) => t.id !== track.id));
    } catch (err) {
      window.alert(err.message);
    }
  }

  return (
    <>
      <PageHeader
        title="Thư viện"
        subtitle="Tất cả bài hát trong thư viện của bạn. Chọn nút phát để nghe ngay."
        action={
          <Button as={Link} href="/app/uploads" pill>
            <IconUpload size={17} aria-hidden="true" />
            Tải lên
          </Button>
        }
      />

      <Card panel>
        <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
          <Tabs items={TABS} active={tab} onChange={setTab} ariaLabel="Lọc theo trạng thái" />
          <label className="relative sm:w-72">
            <span className="sr-only">Tìm theo tiêu đề hoặc nghệ sĩ</span>
            <IconSearch
              size={16}
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--fg-subtle)]"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm tiêu đề, nghệ sĩ…"
              className="h-9 w-full rounded-full border border-[var(--border)] bg-[var(--surface)] pl-10 pr-4 text-sm placeholder:text-[var(--fg-subtle)] focus:border-[var(--border-focus)] focus:outline-none"
            />
          </label>
        </div>

        {error ? (
          <div role="alert" className="p-5 text-sm text-[var(--danger)]">
            <p>{error}</p>
            <Button onClick={load} className="mt-3">Thử lại</Button>
          </div>
        ) : <TrackTable
          tracks={tracks}
          loading={loading}
          showStatus
          onDelete={handleDelete}
          caption="Bảng danh sách bản ghi nhạc trong thư viện"
          emptyTitle="Không có kết quả phù hợp"
          emptyDescription="Thử đổi bộ lọc hoặc từ khoá tìm kiếm."
        />}
      </Card>
    </>
  );
}
