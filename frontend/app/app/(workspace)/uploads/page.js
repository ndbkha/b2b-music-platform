"use client";

import { useEffect, useRef, useState } from "react";
import RightsFields from "@/components/rights-fields";
import {emptyRights,uploadRightsDeclaration} from "@/lib/rights-upload.mjs";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { normalizeRole } from "@/lib/roles";
import { activeTiers, createAudioForm, validateAudioFile } from "@/lib/audio-upload.mjs";
import { Button, Card, Field, PageHeader } from "@/components/ui";
import { IconAlert, IconCheckCircle, IconUpload, IconWave } from "@/components/icons";

export default function UploadPage() {
  const inputRef = useRef(null);
  const { user, loading } = useAuth();
  const isArtist = Boolean(user) && normalizeRole(user.role) === "artist";

  const [rights,setRights]=useState(emptyRights);
  const [title, setTitle] = useState("");
  const [tierId, setTierId] = useState("");
  const [tiers, setTiers] = useState([]);
  const [tiersLoading, setTiersLoading] = useState(true);
  const [tiersError, setTiersError] = useState(null);
  const [file, setFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (loading || !isArtist) return;
    let cancelled = false;
    api.get("/api/pricing-tiers")
      .then((response) => {
        if (cancelled) return;
        const available = activeTiers(response);
        setTiers(available);
        setTierId(available.length ? String(available[0].id) : "");
      })
      .catch((requestError) => {
        if (!cancelled) setTiersError(requestError.message || "Không tải được hạng giá.");
      })
      .finally(() => {
        if (!cancelled) setTiersLoading(false);
      });
    return () => { cancelled = true; };
  }, [loading, isArtist]);

  function pickFile(nextFile) {
    const message = validateAudioFile(nextFile);
    setError(message);
    setFile(message ? null : nextFile);
    if (!message && !title) setTitle(nextFile.name.replace(/\.[^.]+$/, ""));
  }

  async function onSubmit(event) {
    event.preventDefault();
    setError(null);
    if (!isArtist) return;
    const fileError = validateAudioFile(file);
    if (fileError) {
      setError(fileError);
      return;
    }
    if (!tiers.some((tier) => String(tier.id) === tierId)) {
      setError("Vui lòng chọn hạng giá cho bài nhạc.");
      return;
    }
    setSubmitting(true);
    try {
      const declaration=await uploadRightsDeclaration(rights,user.id);
      setRights(previous=>({...previous,auth_doc_id:declaration.auth_doc_id}));
      await api.upload("/api/audio/upload", createAudioForm({ file, title, tierId,rights:declaration }));
      setDone(true);
    } catch (err) {
      setError(err.message || "Không thể tải lên tệp.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Tải lên bản nhạc"
        subtitle="Gửi bản nhạc MP3 để quản trị viên xét duyệt."
      />

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Card panel className="p-5">
          {loading ? (
            <p role="status" className="py-8 text-center text-sm text-[var(--fg-muted)]">Đang kiểm tra tài khoản…</p>
          ) : !isArtist ? (
            <p role="alert" className="py-8 text-center text-sm text-[var(--danger)]">Chỉ tài khoản nghệ sĩ được tải nhạc lên.</p>
          ) : done ? (
            <div role="status" className="flex flex-col items-center gap-3 py-10 text-center">
              <IconCheckCircle size={44} className="text-[var(--success)]" aria-hidden="true" />
              <p className="font-bold">Đã tải lên thành công</p>
              <p className="text-sm text-[var(--fg-muted)]">
                Bản ghi đang chờ quản trị viên duyệt.
              </p>
            </div>
          ) : tiersLoading ? (
            <p role="status" className="py-8 text-center text-sm text-[var(--fg-muted)]">Đang tải hạng giá…</p>
          ) : tiersError ? (
            <p role="alert" className="py-8 text-center text-sm text-[var(--danger)]">
              {tiersError} Vui lòng tải lại trang để thử lại.
            </p>
          ) : tiers.length === 0 ? (
            <p role="status" className="py-8 text-center text-sm text-[var(--fg-muted)]">
              Chưa có hạng giá đang hoạt động. Vui lòng liên hệ quản trị viên trước khi tải nhạc lên.
            </p>
          ) : (
            <form onSubmit={onSubmit}><fieldset disabled={submitting} className="min-w-0 space-y-5">
              {/* Vùng kéo-thả */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  pickFile(e.dataTransfer.files?.[0]);
                }}
                className={`rounded-[var(--radius-lg)] border-2 border-dashed p-8 text-center transition-colors ${
                  dragging
                    ? "border-[var(--brand-500)] bg-[color-mix(in_srgb,var(--brand-500)_8%,transparent)]"
                    : "border-[var(--border)]"
                }`}
              >
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--brand-500)_16%,transparent)] text-[var(--brand-400)]">
                  <IconWave size={22} aria-hidden="true" />
                </span>
                <p className="mt-4 break-words font-semibold">
                  {file ? file.name : "Kéo thả tệp audio vào đây"}
                </p>
                <p className="mt-1 text-sm text-[var(--fg-subtle)]">
                  {file
                    ? `${(file.size / 1024 / 1024).toFixed(1)} MB`
                    : "MP3 · tối đa 50 MB"}
                </p>
                <Button pill
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="mt-4"
                  onClick={() => inputRef.current?.click()}
                >
                  <IconUpload size={16} aria-hidden="true" />
                  Chọn tệp
                </Button>
                <input
                  ref={inputRef}
                  type="file"
                  accept=".mp3,audio/mpeg"
                  className="sr-only"
                  onChange={(e) => pickFile(e.target.files?.[0])}
                  aria-label="Chọn tệp audio"
                />
              </div>

              <Field label="Tiêu đề" htmlFor="title" required>
                <input
                  id="title" maxLength={255}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="input"
                  placeholder="Aurora — Ambient Mix"
                  required
                />
              </Field>

              <Field label="Hạng giá" htmlFor="tier-id" required>
                <select
                  id="tier-id"
                  value={tierId}
                  onChange={(e) => setTierId(e.target.value)}
                  className="select"
                  required
                >
                  {tiers.map((tier) => (
                    <option key={tier.id} value={tier.id}>
                      {tier.tier_name} · {Number(tier.base_price).toLocaleString("vi-VN")} đ/tháng
                    </option>
                  ))}
                </select>
              </Field>

              <RightsFields value={rights} onChange={setRights} userId={user.id}/>
              {error ? (
                <p role="alert" className="flex items-center gap-2 text-sm text-[var(--danger)]">
                  <IconAlert size={16} aria-hidden="true" />
                  {error}
                </p>
              ) : null}

              <Button type="submit" pill size="lg" className="w-full" disabled={submitting}>
                {submitting ? "Đang tải lên…" : "Tải lên"}
              </Button>
            </fieldset></form>
          )}
        </Card>

        <Card panel className="h-fit p-5">
          <h2 className="text-base font-bold">Quy trình duyệt</h2>
          <ol className="mt-4 space-y-4">
            {[
              ["Bạn tải lên", "Bản ghi vào hàng đợi với trạng thái “Chờ duyệt”."],
              ["Quản trị viên duyệt", "Kiểm tra metadata, âm thanh và hồ sơ đủ hai lớp quyền."],
              ["Bài nhạc được duyệt", "Khách hàng có bản quyền còn hiệu lực mới có thể phát bài nhạc."],
            ].map(([title, desc], i) => (
              <li key={title} className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--brand-500)_16%,transparent)] text-xs font-bold text-[var(--brand-400)]">
                  {i + 1}
                </span>
                <div>
                  <p className="text-sm font-semibold">{title}</p>
                  <p className="mt-0.5 text-sm text-[var(--fg-muted)]">{desc}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-5 rounded-[var(--radius-md)] bg-[var(--surface-sunken)] p-3 text-xs leading-relaxed text-[var(--fg-subtle)]">
            Bản ghi bị từ chối kèm lý do sẽ quay lại trạng thái “Từ chối” và chỉ người tải lên
            hoặc quản trị viên nhìn thấy.
          </div>
        </Card>
      </div>
    </>
  );
}
