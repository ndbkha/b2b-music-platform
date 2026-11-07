"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { Button, Card, Field, PageHeader } from "@/components/ui";
import { IconAlert, IconCheckCircle, IconUpload, IconWave } from "@/components/icons";

const ACCEPTED = ["audio/mpeg", "audio/wav", "audio/x-wav", "audio/mp4", "audio/x-m4a", "audio/ogg"];
const MAX_SIZE = 100 * 1024 * 1024;

export default function UploadPage() {
  const router = useRouter();
  const inputRef = useRef(null);

  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [file, setFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  function validate(nextFile) {
    if (!nextFile) return "Chọn một tệp audio.";
    if (!ACCEPTED.includes(nextFile.type)) {
      return "Định dạng không hỗ trợ. Chấp nhận MP3, WAV, M4A, OGG.";
    }
    if (nextFile.size > MAX_SIZE) {
      return "Tệp vượt quá 100 MB.";
    }
    return null;
  }

  function pickFile(nextFile) {
    const message = validate(nextFile);
    setError(message);
    if (!message) {
      setFile(nextFile);
      if (!title) setTitle(nextFile.name.replace(/\.[^.]+$/, ""));
    }
  }

  async function onSubmit(event) {
    event.preventDefault();
    setError(null);
    if (!title.trim() || !artist.trim()) {
      setError("Tiêu đề và nghệ sĩ là bắt buộc.");
      return;
    }
    if (!file) {
      setError("Chọn một tệp audio để tải lên.");
      return;
    }
    setSubmitting(true);
    try {
      const form = new FormData();
      form.append("title", title.trim());
      form.append("artist", artist.trim());
      form.append("audio", file);
      await api.upload("/api/tracks", form);
      setDone(true);
      setTimeout(() => router.push("/app/library"), 1200);
    } catch (err) {
      setError(err.message || "Không thể tải lên tệp.");
      setSubmitting(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Tải lên bản nhạc"
        subtitle="Bản ghi mới sẽ ở trạng thái “Chờ duyệt” cho tới khi quản trị viên nội dung phê duyệt."
      />

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Card className="card-pad">
          {done ? (
            <div role="status" className="flex flex-col items-center gap-3 py-10 text-center">
              <IconCheckCircle size={44} className="text-[var(--success)]" aria-hidden="true" />
              <p className="font-bold">Đã tải lên thành công</p>
              <p className="text-sm text-[var(--fg-muted)]">
                Bản ghi đang chờ duyệt. Đang chuyển tới thư viện…
              </p>
            </div>
          ) : (
            <form onSubmit={onSubmit} noValidate className="space-y-5">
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
                <p className="mt-4 font-semibold">
                  {file ? file.name : "Kéo thả tệp audio vào đây"}
                </p>
                <p className="mt-1 text-sm text-[var(--fg-subtle)]">
                  {file
                    ? `${(file.size / 1024 / 1024).toFixed(1)} MB`
                    : "MP3, WAV, M4A, OGG · tối đa 100 MB"}
                </p>
                <Button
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
                  accept={ACCEPTED.join(",")}
                  className="sr-only"
                  onChange={(e) => pickFile(e.target.files?.[0])}
                  aria-label="Chọn tệp audio"
                />
              </div>

              <Field label="Tiêu đề" htmlFor="title" required>
                <input
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="input"
                  placeholder="Aurora — Ambient Mix"
                  required
                />
              </Field>

              <Field label="Nghệ sĩ" htmlFor="artist" required>
                <input
                  id="artist"
                  value={artist}
                  onChange={(e) => setArtist(e.target.value)}
                  className="input"
                  placeholder="Nami"
                  required
                />
              </Field>

              {error ? (
                <p role="alert" className="flex items-center gap-2 text-sm text-[var(--danger)]">
                  <IconAlert size={16} aria-hidden="true" />
                  {error}
                </p>
              ) : null}

              <Button type="submit" size="lg" className="w-full" disabled={submitting}>
                {submitting ? "Đang tải lên…" : "Tải lên"}
              </Button>
            </form>
          )}
        </Card>

        <Card className="card-pad h-fit">
          <h2 className="text-base font-bold">Quy trình duyệt</h2>
          <ol className="mt-4 space-y-4">
            {[
              ["Bạn tải lên", "Bản ghi vào hàng đợi với trạng thái “Chờ duyệt”."],
              ["Quản trị viên duyệt", "Kiểm tra metadata và chất lượng âm thanh."],
              ["Vào thư viện chung", "Sau khi duyệt, mọi thành viên đều nghe và thêm vào playlist được."],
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
