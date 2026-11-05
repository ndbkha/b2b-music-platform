"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Avatar, Badge, Button, Card, EmptyState, Field, PageHeader } from "@/components/ui";
import { IconPlus, IconUsers } from "@/components/icons";

const ROLE_LABEL = {
  owner: { label: "Chủ sở hữu", tone: "brand" },
  admin: { label: "Quản trị viên", tone: "warning" },
  member: { label: "Thành viên", tone: "neutral" },
  viewer: { label: "Chỉ xem", tone: "neutral" },
};

export default function TeamPage() {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("member");
  const [inviteError, setInviteError] = useState(null);
  const [invited, setInvited] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setMembers(await api.get("/api/team"));
    } catch {
      setMembers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function onInvite(event) {
    event.preventDefault();
    setInviteError(null);
    setInvited(false);
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setInviteError("Nhập email hợp lệ.");
      return;
    }
    try {
      await api.post("/api/team/invitations", { email: email.trim(), role });
      setInvited(true);
      setEmail("");
      load();
    } catch (err) {
      setInviteError(err.message);
    }
  }

  return (
    <>
      <PageHeader
        title="Đội nhóm"
        subtitle="Quản lý thành viên, vai trò và lời mời tham gia tổ chức."
      />

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <Card>
          <div className="border-b border-[var(--border)] px-5 py-4">
            <h2 className="text-base font-bold">Thành viên</h2>
            <p className="mt-0.5 text-sm text-[var(--fg-muted)]">
              {members.length} người trong tổ chức
            </p>
          </div>
          {loading ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="skeleton h-14 w-full" />
              ))}
            </div>
          ) : members.length === 0 ? (
            <EmptyState
              icon={IconUsers}
              title="Chưa có thành viên nào khác"
              description="Mời đồng nghiệp bằng email để họ cùng nghe và quản lý thư viện."
            />
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {members.map((m) => {
                const cfg = ROLE_LABEL[m.role] ?? ROLE_LABEL.member;
                return (
                  <li key={m.id} className="flex items-center gap-3 px-5 py-3.5">
                    <Avatar name={m.display_name} size={38} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{m.display_name}</p>
                      <p className="truncate text-xs text-[var(--fg-subtle)]">{m.email}</p>
                    </div>
                    <Badge tone={cfg.tone}>{cfg.label}</Badge>
                    {m.status !== "active" ? <Badge tone="warning">{m.status}</Badge> : null}
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card className="card-pad h-fit">
          <h2 className="text-base font-bold">Mời thành viên</h2>
          <p className="mt-1 text-sm text-[var(--fg-muted)]">
            Người được mời nhận email xác nhận, có hiệu lực 7 ngày.
          </p>
          <form onSubmit={onInvite} noValidate className="mt-5 space-y-4">
            <Field label="Email" htmlFor="inv-email" error={inviteError}>
              <input
                id="inv-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input"
                placeholder="dongnhan@congty.vn"
                required
                aria-invalid={inviteError ? "true" : undefined}
              />
            </Field>
            <Field label="Vai trò" htmlFor="inv-role" hint="Vai trò “Quản trị viên” có quyền duyệt nội dung trong tổ chức.">
              <select id="inv-role" value={role} onChange={(e) => setRole(e.target.value)} className="select">
                <option value="member">Thành viên</option>
                <option value="viewer">Chỉ xem</option>
                <option value="admin">Quản trị viên</option>
              </select>
            </Field>
            <Button type="submit" variant="secondary" className="w-full">
              <IconPlus size={17} aria-hidden="true" />
              Gửi lời mời
            </Button>
            {invited ? (
              <p role="status" className="text-sm text-[var(--success)]">
                Lời mời đã gửi tới hộp thư.
              </p>
            ) : null}
          </form>
        </Card>
      </div>
    </>
  );
}
