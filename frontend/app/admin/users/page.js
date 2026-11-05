"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Avatar, Badge, Button, Card, PageHeader } from "@/components/ui";
import { IconAlert } from "@/components/icons";

const STATUS = {
  active: { label: "Hoạt động", tone: "success" },
  invited: { label: "Đã mời", tone: "warning" },
  suspended: { label: "Bị khoá", tone: "danger" },
};

const ROLE = {
  owner: { label: "Chủ sở hữu", tone: "brand" },
  admin: { label: "Quản trị viên", tone: "warning" },
  member: { label: "Thành viên", tone: "neutral" },
  viewer: { label: "Chỉ xem", tone: "neutral" },
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setUsers(await api.get("/api/admin/users"));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function setStatus(user, status) {
    setBusyId(user.id);
    setError(null);
    try {
      await api.patch(`/api/admin/users/${user.id}/status`, { status });
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, status } : u)),
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <PageHeader
        title="Người dùng"
        subtitle="Toàn bộ tài khoản trên hệ thống, theo tổ chức và vai trò."
      />

      {error ? (
        <div role="alert" className="mb-5 flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[color-mix(in_srgb,var(--danger)_40%,transparent)] bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] p-3 text-sm text-[var(--danger)]">
          <IconAlert size={18} className="mt-px shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      <Card>
        {loading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="skeleton h-14 w-full" />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <caption className="sr-only">Danh sách người dùng hệ thống</caption>
              <thead>
                <tr className="border-b border-[var(--border)] text-left text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
                  <th scope="col" className="px-4 py-3">Người dùng</th>
                  <th scope="col" className="px-2 py-3">Tổ chức</th>
                  <th scope="col" className="px-2 py-3">Gói</th>
                  <th scope="col" className="px-2 py-3">Vai trò</th>
                  <th scope="col" className="px-2 py-3">Trạng thái</th>
                  <th scope="col" className="px-4 py-3 text-right">Hành động</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const st = STATUS[u.status] ?? STATUS.active;
                  const rl = ROLE[u.role] ?? ROLE.member;
                  return (
                    <tr key={u.id} className="border-b border-[var(--border)] last:border-0 hover:bg-[var(--surface-hover)]">
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-3">
                          <Avatar name={u.display_name} size={32} />
                          <div className="min-w-0">
                            <p className="truncate font-semibold">{u.display_name}</p>
                            <p className="truncate text-xs text-[var(--fg-subtle)]">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="max-w-[180px] truncate px-2 py-2.5 text-[var(--fg-muted)]">
                        {u.organization_name || "—"}
                      </td>
                      <td className="px-2 py-2.5">
                        <Badge tone={u.plan === "business" ? "brand" : "neutral"}>{u.plan || "—"}</Badge>
                      </td>
                      <td className="px-2 py-2.5"><Badge tone={rl.tone}>{rl.label}</Badge></td>
                      <td className="px-2 py-2.5"><Badge tone={st.tone}>{st.label}</Badge></td>
                      <td className="px-4 py-2.5 text-right">
                        {u.status === "suspended" ? (
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={busyId === u.id}
                            onClick={() => setStatus(u, "active")}
                          >
                            Mở khoá
                          </Button>
                        ) : (
                          <Button
                            variant="danger"
                            size="sm"
                            disabled={busyId === u.id || u.role === "owner"}
                            onClick={() => setStatus(u, "suspended")}
                          >
                            Khoá
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
