"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import AuthLayout from "@/components/auth-layout";
import { Button, Field } from "@/components/ui";
import { IconAlert, IconArrowRight, IconCheck } from "@/components/icons";
import { useAuth } from "@/lib/auth";
import {checkoutReturnPath} from "@/lib/licensing-ui.mjs";
import { getRoleConfig, normalizeRole } from "@/lib/roles";

const HIGHLIGHTS = [
  "Nhạc đã có hồ sơ quyền được kiểm tra",
  "Giấy phép gắn với cơ sở và thời hạn sử dụng",
  "Chứng nhận PDF và mã QR để đối chiếu",
];

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const next = params.get("next") || "/app";

  async function onSubmit(event) {
    event.preventDefault();
    setError(null);
    const nextErrors = {};
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      nextErrors.email = "Nhập email công việc hợp lệ.";
    }
    if (!password) {
      nextErrors.password = "Nhập mật khẩu để tiếp tục.";
    }
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      router.push((normalizeRole(user.role)==="client"&&checkoutReturnPath(next))||getRoleConfig(user.role).home);
    } catch (err) {
      setError(err.message || "Không thể đăng nhập. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      {error ? (
        <div
          role="alert"
          aria-live="assertive"
          className="mb-5 flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[color-mix(in_srgb,var(--danger)_40%,transparent)] bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] p-3 text-sm text-[var(--danger)]"
        >
          <IconAlert size={18} className="mt-px shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      <form onSubmit={onSubmit} noValidate className="space-y-4" aria-busy={submitting}>
        <Field label="Email công việc" htmlFor="email" error={fieldErrors.email}>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            autoFocus
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setFieldErrors((current) => ({ ...current, email: undefined }));
              setError(null);
            }}
            className="input input-pill"
            placeholder="ten@congty.vn"
            aria-invalid={fieldErrors.email ? "true" : undefined}
            aria-describedby={fieldErrors.email ? "email-error" : undefined}
          />
        </Field>

        <Field label="Mật khẩu" htmlFor="password" error={fieldErrors.password}>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setFieldErrors((current) => ({ ...current, password: undefined }));
                setError(null);
              }}
              className="input input-pill pr-16"
              placeholder="••••••••"
              aria-invalid={fieldErrors.password ? "true" : undefined}
              aria-describedby={fieldErrors.password ? "password-error" : undefined}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              aria-pressed={showPassword}
              className="absolute right-1 top-1/2 -translate-y-1/2 rounded-[var(--radius-sm)] px-2 py-1 text-xs font-semibold text-[var(--fg-subtle)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--fg)]"
            >
              {showPassword ? "Ẩn" : "Hiện"}
            </button>
          </div>
        </Field>

        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 text-sm">
          <label className="flex min-w-0 cursor-pointer items-center gap-2 text-[var(--fg-muted)]">
            <input
              type="checkbox"
              name="remember"
              className="h-4 w-4 cursor-pointer rounded border-[var(--border-strong)] accent-[var(--brand-500)]"
            />
            Ghi nhớ đăng nhập
          </label>
          <Link
            href="/forgot-password"
            className="ml-auto shrink-0 font-semibold text-[var(--brand-400)] hover:underline"
          >
            Quên mật khẩu?
          </Link>
        </div>

        <Button type="submit" pill size="lg" className="w-full" disabled={submitting} aria-live="polite">
          {submitting ? "Đang xác thực…" : "Đăng nhập"}
          {!submitting ? <IconArrowRight size={18} aria-hidden="true" /> : null}
        </Button>
      </form>
    </>
  );
}

export default function LoginPage() {
  return (
    <AuthLayout
      title="Đăng nhập"
      subtitle="Quản lý bản nhạc, giấy phép và cơ sở của bạn."
      aside={
        <>
          <h2 className="text-3xl leading-tight tracking-tight">
            Âm nhạc của bạn,
            <br />
            ở đúng nơi bạn cần.
          </h2>
          <ul className="mt-8 space-y-3.5">
            {HIGHLIGHTS.map((h) => (
              <li key={h} className="flex items-start gap-3 text-sm text-[var(--fg-muted)]">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--success)_18%,transparent)] text-[var(--success)]">
                  <IconCheck size={12} aria-hidden="true" />
                </span>
                {h}
              </li>
            ))}
          </ul>
        </>
      }
      footer={
        <>
          Chưa có tài khoản?{" "}
          <Link href="/register" className="font-semibold text-[var(--brand-400)] hover:underline">
            Tạo tài khoản
          </Link>
        </>
      }
    >
      <Suspense fallback={<div className="skeleton h-64 w-full" />}>
        <LoginForm />
      </Suspense>
    </AuthLayout>
  );
}
