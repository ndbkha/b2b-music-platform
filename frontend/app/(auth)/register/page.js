"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import AuthLayout from "@/components/auth-layout";
import { Button, Field } from "@/components/ui";
import { IconAlert, IconArrowRight, IconCheck } from "@/components/icons";
import { useAuth } from "@/lib/auth";
import { ROLES, getRoleConfig } from "@/lib/roles";

const STEPS = [
  { key: "org", title: "Tạo tổ chức", desc: "Đặt tên công ty và miền email để xác định thành viên." },
  { key: "roles", title: "Phân quyền", desc: "Gửi lời mời cho đồng nghiệp với vai trò phù hợp." },
  { key: "upload", title: "Upload thư viện", desc: "Thêm nhạc và bật quy trình duyệt nội dung." },
];

function RegistrationForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { register } = useAuth();
  const plan = params.get("plan") || "starter";

  const [form, setForm] = useState({
    displayName: "",
    email: "",
    orgName: "",
    password: "",
    role: "client",
  });
  const [errors, setErrors] = useState({});
  const [topError, setTopError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  function validate() {
    const next = {};
    if (form.displayName.trim().length < 2) next.displayName = "Nhập họ tên (tối thiểu 2 ký tự).";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) next.email = "Nhập email hợp lệ.";
    if (form.orgName.trim().length < 2) next.orgName = "Nhập tên tổ chức (tối thiểu 2 ký tự).";
    if (form.password.length < 8) next.password = "Mật khẩu tối thiểu 8 ký tự.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function onSubmit(event) {
    event.preventDefault();
    setTopError(null);
    if (!validate()) return;
    setSubmitting(true);
    try {
      const user = await register({
        full_name: form.displayName.trim(),
        email: form.email.trim(),
        password: form.password,
        business_name: form.orgName.trim(),
        role: form.role === "artist" ? "ARTIST" : "BUSINESS",
      });
      router.push(getRoleConfig(user.role).home);
    } catch (err) {
      setTopError(err.message || "Không thể tạo tài khoản. Vui lòng thử lại.");
      setSubmitting(false);
    }
  }

  return (
    <>
      {topError ? (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[color-mix(in_srgb,var(--danger)_40%,transparent)] bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] p-3 text-sm text-[var(--danger)]"
        >
          <IconAlert size={18} className="mt-px shrink-0" aria-hidden="true" />
          <span>{topError}</span>
        </div>
      ) : null}

      <form onSubmit={onSubmit} noValidate className="space-y-4 sm:space-y-5">
        <Field label="Họ và tên" htmlFor="displayName" error={errors.displayName}>
          <input
            id="displayName"
            type="text"
            autoComplete="name"
            value={form.displayName}
            onChange={set("displayName")}
            className="input"
            placeholder="Nguyễn Văn An"
            aria-invalid={errors.displayName ? "true" : undefined}
          />
        </Field>

        <Field label="Email công việc" htmlFor="reg-email" error={errors.email} hint="Tài khoản tổ chức của bạn sẽ tạo ở email này.">
          <input
            id="reg-email"
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={set("email")}
            className="input"
            placeholder="an@congty.vn"
            aria-invalid={errors.email ? "true" : undefined}
          />
        </Field>

        <Field label="Tên tổ chức" htmlFor="orgName" error={errors.orgName}>
          <input
            id="orgName"
            type="text"
            autoComplete="organization"
            value={form.orgName}
            onChange={set("orgName")}
            className="input"
            placeholder="Công ty ABC"
            aria-invalid={errors.orgName ? "true" : undefined}
          />
        </Field>

        <Field label="Mật khẩu" htmlFor="reg-password" error={errors.password} hint="Tối thiểu 8 ký tự.">
          <input
            id="reg-password"
            type="password"
            autoComplete="new-password"
            value={form.password}
            onChange={set("password")}
            className="input"
            placeholder="••••••••"
            aria-invalid={errors.password ? "true" : undefined}
          />
        </Field>

        <Field label="Loại tài khoản" htmlFor="reg-role">
          <select id="reg-role" value={form.role} onChange={set("role")} className="select">
            {Object.entries(ROLES)
              .filter(([role]) => role !== "admin")
              .map(([role, config]) => (
                <option key={role} value={role}>
                  {config.label} — {config.description}
                </option>
              ))}
          </select>
        </Field>

        <Button type="submit" size="lg" className="w-full" disabled={submitting}>
          {submitting ? "Đang tạo tổ chức…" : "Tạo tổ chức"}
          {!submitting ? <IconArrowRight size={18} aria-hidden="true" /> : null}
        </Button>

        <p className="px-1 text-center text-xs leading-relaxed text-[var(--fg-subtle)]">
          Đăng ký nghĩa là bạn đồng ý với Điều khoản sử dụng và Chính sách bảo mật.
          Gói {plan === "enterprise" ? "Enterprise (liên hệ sales)" : "Starter"} — miễn phí, không cần thẻ.
        </p>
      </form>
    </>
  );
}

export default function RegisterPage() {
  return (
    <AuthLayout
      title="Tạo tổ chức"
      subtitle="Miễn phí cho 5 thành viên. Tạo xong trong 2 phút."
      aside={
        <>
          <h2 className="text-3xl leading-tight tracking-tight">Ba bước là dùng được.</h2>
          <ol className="mt-8 space-y-6">
            {STEPS.map((s, i) => (
              <li key={s.key} className="flex gap-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--brand-500)_18%,transparent)] text-sm font-bold text-[var(--brand-400)]">
                  {i + 1}
                </span>
                <div>
                  <p className="font-bold">{s.title}</p>
                  <p className="mt-0.5 text-sm text-[var(--fg-muted)]">{s.desc}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-10 flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-3 text-xs text-[var(--fg-subtle)]">
            <IconCheck size={14} className="text-[var(--success)]" aria-hidden="true" />
            Dữ liệu của bạn thuộc về bạn. Xuất bất kỳ lúc nào.
          </div>
        </>
      }
      footer={
        <>
          Đã có tài khoản?{" "}
          <Link href="/login" className="font-semibold text-[var(--brand-400)] hover:underline">
            Đăng nhập
          </Link>
        </>
      }
    >
      <Suspense fallback={<div className="skeleton h-72 w-full" />}>
        <RegistrationForm />
      </Suspense>
    </AuthLayout>
  );
}
