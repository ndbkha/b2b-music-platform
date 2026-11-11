"use client";

import { useState } from "react";
import Link from "next/link";
import AuthLayout from "@/components/auth-layout";
import { Button, Field } from "@/components/ui";
import { IconArrowRight, IconCheckCircle } from "@/components/icons";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    await new Promise((r) => setTimeout(r, 600));
    setSubmitting(false);
    setSent(true);
  }

  return (
    <AuthLayout
      title="Đặt lại mật khẩu"
      subtitle="Nhập email công việc, chúng tôi sẽ gửi liên kết đặt lại mật khẩu."
      aside={
        <>
          <h2 className="text-3xl leading-tight tracking-tight">Không lấy lại được mật khẩu?</h2>
          <p className="mt-4 text-sm leading-relaxed text-[var(--fg-muted)]">
            Liên kết đặt lại có hiệu lực 60 phút và chỉ dùng được một lần. Nếu bạn không nhận được
            email, hãy kiểm tra thư mục spam hoặc liên hệ quản trị viên tổ chức.
          </p>
        </>
      }
      footer={
        <Link href="/login" className="font-semibold text-[var(--brand-400)] hover:underline">
          Quay lại đăng nhập
        </Link>
      }
    >
      {sent ? (
        <div
          role="status"
          className="flex flex-col items-center gap-4 rounded-[var(--radius-lg)] border border-[color-mix(in_srgb,var(--success)_40%,transparent)] bg-[color-mix(in_srgb,var(--success)_10%,transparent)] p-6 text-center"
        >
          <IconCheckCircle size={40} className="text-[var(--success)]" aria-hidden="true" />
          <div>
            <p className="font-bold">Đã gửi liên kết đặt lại</p>
            <p className="mt-1 text-sm text-[var(--fg-muted)]">
              Kiểm tra hộp thư <span className="font-semibold text-[var(--fg)]">{email}</span> để tiếp tục.
            </p>
          </div>
          <Button pill variant="secondary" onClick={() => setSent(false)}>
            Gửi lại email
          </Button>
        </div>
      ) : (
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <Field label="Email công việc" htmlFor="fp-email">
            <input
              id="fp-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input input-pill"
              placeholder="ten@congty.vn"
            />
          </Field>
          <Button type="submit" pill size="lg" className="w-full" disabled={submitting}>
            {submitting ? "Đang gửi…" : "Gửi liên kết đặt lại"}
            {!submitting ? <IconArrowRight size={18} aria-hidden="true" /> : null}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
