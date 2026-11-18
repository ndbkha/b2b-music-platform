"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Button, Card, EmptyState, Field, PageHeader } from "@/components/ui";
import { IconAlert, IconPlus, IconPlaylist } from "@/components/icons";

const VISIBILITY = {
  private: { label: "Riêng tư", tone: "neutral" },
  org: { label: "Cả tổ chức", tone: "info" },
  public: { label: "Công khai", tone: "brand" },
};

export default function PlaylistsPage() {
  const [playlists, setPlaylists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState("org");
  const [error, setError] = useState(null);
  const [loadError, setLoadError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const response = await api.get("/api/playlists");
      const list = Array.isArray(response) ? response : response?.data;
      if (!Array.isArray(list)) throw new Error("Danh sách playlist không hợp lệ.");
      setPlaylists(list);
    } catch (err) {
      setPlaylists([]);
      setLoadError(err.message || "Không thể tải danh sách playlist.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function onCreate(event) {
    event.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError("Tên playlist là bắt buộc.");
      return;
    }
    try {
      const response = await api.post("/api/playlists", {
        name: name.trim(),
        description: description.trim() || null,
        visibility,
      });
      const created = response?.data ?? response;
      if (!created || created.id == null || typeof created.name !== "string") {
        throw new Error("Thông tin playlist vừa tạo không hợp lệ.");
      }
      setPlaylists((prev) => [{ ...created, track_count: 0 }, ...prev]);
      setName("");
      setDescription("");
      setCreating(false);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <PageHeader
        title="Playlist"
        subtitle="Tạo bộ sưu tập riêng để quay lại nghe bất cứ lúc nào."
        action={
          <Button onClick={() => setCreating((v) => !v)} pill>
            <IconPlus size={17} aria-hidden="true" />
            Playlist mới
          </Button>
        }
      />

      {creating ? (
        <Card panel className="mb-5 p-5">
          <form onSubmit={onCreate} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Tên playlist" htmlFor="pl-name" required>
                <input
                  id="pl-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="input"
                  placeholder="Showroom — Không gian chính"
                  required
                />
              </Field>
              <Field label="Phạm vi hiển thị" htmlFor="pl-vis">
                <select
                  id="pl-vis"
                  value={visibility}
                  onChange={(e) => setVisibility(e.target.value)}
                  className="select"
                >
                  <option value="private">Riêng tư — chỉ bạn</option>
                  <option value="org">Cả tổ chức — mọi thành viên</option>
                  <option value="public">Công khai — có link chia sẻ</option>
                </select>
              </Field>
            </div>
            <Field label="Mô tả" htmlFor="pl-desc" hint="Tuỳ chọn — giúp đồng nghiệp hiểu mục đích playlist.">
              <textarea
                id="pl-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="textarea"
                placeholder="Nhạc nền cho khu vực khách chờ, cập nhật hàng tháng."
              />
            </Field>
            {error ? (
              <p role="alert" className="flex items-center gap-2 text-sm text-[var(--danger)]">
                <IconAlert size={16} aria-hidden="true" />
                {error}
              </p>
            ) : null}
            <div className="flex gap-2">
              <Button type="submit">Tạo playlist</Button>
              <Button type="button" variant="ghost" onClick={() => setCreating(false)}>
                Huỷ
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="skeleton h-40 w-full" />
          ))}
        </div>
      ) : loadError ? (
        <Card panel className="p-5">
          <p role="alert" className="text-sm text-[var(--danger)]">{loadError}</p>
          <Button variant="secondary" onClick={load} className="mt-3">Thử lại</Button>
        </Card>
      ) : playlists.length === 0 ? (
        <Card panel>
          <EmptyState
            icon={IconPlaylist}
            title="Chưa có playlist nào"
            description="Tạo playlist đầu tiên để gom nhạc theo kênh hoặc không gian sử dụng."
            action={
              <Button onClick={() => setCreating(true)} pill>
                <IconPlus size={17} aria-hidden="true" />
                Tạo playlist
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {playlists.map((p) => {
            const vis = VISIBILITY[p.visibility] ?? VISIBILITY.private;
            return (
              <div key={p.id} className="card-album group/card">
                <div className="flex items-start justify-between gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[color-mix(in_srgb,var(--brand-500)_16%,transparent)] text-[var(--brand-400)]">
                    <IconPlaylist size={18} aria-hidden="true" />
                  </span>
                  <span className={`badge badge-${vis.tone}`}>{vis.label}</span>
                </div>
                <h3 className="mt-4 truncate text-base font-bold">{p.name}</h3>
                <p className="mt-1 line-clamp-2 min-h-[2.5rem] text-sm text-[var(--fg-muted)]">
                  {p.description || "Chưa có mô tả."}
                </p>
                <p className="mt-3 text-xs text-[var(--fg-subtle)]">
                  {p.total_tracks ?? p.track_count ?? 0} bản ghi · tạo bởi {p.created_by_name || "—"}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
