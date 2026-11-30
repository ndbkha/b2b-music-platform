"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { getRoleConfig } from "@/lib/roles";
import { useTheme } from "@/lib/theme";
import { Avatar, Button, Card, Field, PageHeader } from "@/components/ui";
import { IconMoon, IconSun } from "@/components/icons";

export default function SettingsPage() {
  const { user, refresh } = useAuth();
  const { theme, toggle } = useTheme();
  const [displayName, setDisplayName] = useState(user?.full_name || "");
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDisplayName(user?.full_name || "");
  }, [user?.full_name]);

  async function onSave(event) {
    event.preventDefault();
    setError(null);
    setSaved(false);
    setSaving(true);
    try {
      await api.put("/api/auth/profile", { full_name: displayName.trim() });
      await refresh();
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader title="Cài đặt" subtitle="Tuỳ chỉnh hồ sơ cá nhân và giao diện." />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card panel className="p-5">
          <h2 className="text-base font-bold">Hồ sơ</h2>
          <div className="mt-5 flex items-center gap-4">
            <Avatar name={user?.full_name} size={56} />
            <div>
              <p className="text-sm font-medium">{user?.full_name || "Hồ sơ cá nhân"}</p>
              <p className="mt-1.5 text-xs text-[var(--fg-subtle)]">Ảnh đại diện được tạo từ tên của bạn.</p>
            </div>
          </div>
          <form onSubmit={onSave} className="mt-6 space-y-4">
            <Field label="Họ và tên" htmlFor="s-name">
              <input
                id="s-name" required maxLength={255}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="input"
              />
            </Field>
            <Field label="Email" htmlFor="s-email" hint="Email do quản trị viên hệ thống quản lý.">
              <input id="s-email" value={user?.email || ""} readOnly disabled className="input" />
            </Field>
            <Field label="Vai trò" htmlFor="s-role">
              <input
                id="s-role"
                value={getRoleConfig(user?.role).label}
                readOnly
                disabled
                className="input"
              />
            </Field>
            <div className="flex items-center gap-3">
              <Button type="submit" pill disabled={saving}>
                {saving ? "Đang lưu…" : "Lưu thay đổi"}
              </Button>
              {saved ? <span role="status" className="text-sm text-[var(--success)]">Đã lưu.</span> : null}
              {error ? <span role="alert" className="text-sm text-[var(--danger)]">{error}</span> : null}
            </div>
          </form>
        </Card>

        <Card panel className="h-fit p-5">
          <h2 className="text-base font-bold">Giao diện</h2>
          <p className="mt-1 text-sm text-[var(--fg-muted)]">
            Chọn giao diện tối cho môi trường làm việc lâu, sáng cho khi trình chiếu.
          </p>
          <div className="mt-5 grid grid-cols-2 gap-3">
            {[
              { value: "dark", label: "Tối", Icon: IconMoon },
              { value: "light", label: "Sáng", Icon: IconSun },
            ].map((option) => {
              const active = theme === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => {
                    if (!active) toggle();
                  }}
                  aria-pressed={active}
                  className={`flex flex-col items-start gap-3 rounded-[var(--radius-md)] border p-3 text-left transition-colors ${
                    active
                      ? "border-[var(--brand-500)] bg-[color-mix(in_srgb,var(--brand-500)_10%,transparent)]"
                      : "border-[var(--border)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  <span
                    className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--surface-hover)] text-[var(--fg-muted)]"
                  >
                    <option.Icon size={17} aria-hidden="true" />
                  </span>
                  <span className="text-sm font-semibold">{option.label}</span>
                </button>
              );
            })}
          </div>
        </Card>
      </div>
    </>
  );
}
