"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { IconArrowLeft, IconCheckCircle, IconCreditCard, IconShield } from "@/components/icons";
import StorefrontHeader from "@/components/storefront-header";
import { Badge, Button, Card, Field, PageHeader } from "@/components/ui";
import { STOREFRONT_PLANS, STOREFRONT_STORAGE_KEY } from "@/lib/storefront";

const QR_SIZE = 19;

function QrPreview() {
  const cells = Array.from({ length: QR_SIZE * QR_SIZE }, (_, index) => {
    const row = Math.floor(index / QR_SIZE);
    const column = index % QR_SIZE;
    const finder = [
      [1, 1],
      [1, 11],
      [11, 1],
    ].find(([top, left]) => row >= top && row < top + 7 && column >= left && column < left + 7);

    let dark;
    if (finder) {
      const localRow = row - finder[0];
      const localColumn = column - finder[1];
      dark =
        localRow === 0 || localRow === 6 || localColumn === 0 || localColumn === 6 ||
        (localRow >= 2 && localRow <= 4 && localColumn >= 2 && localColumn <= 4);
    } else {
      dark = (row * 11 + column * 7 + row * column) % 5 < 2;
    }

    return <span key={index} className={dark ? "bg-[#19221c]" : "bg-white"} />;
  });

  return (
    <div
      aria-label="Mã QR thanh toán mô phỏng"
      className="mx-auto grid aspect-square w-40 grid-cols-[repeat(19,minmax(0,1fr))] gap-px border-[10px] border-white bg-white p-1"
      role="img"
    >
      {cells}
    </div>
  );
}

export default function StorefrontCheckoutForm({ planKey }) {
  const router = useRouter();
  const [paymentMethod, setPaymentMethod] = useState("qr");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const plan = STOREFRONT_PLANS[planKey] || STOREFRONT_PLANS.starter;

  function handleSubmit(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const expiresAt = new Date();
    expiresAt.setMonth(expiresAt.getMonth() + 1);

    try {
      window.localStorage.setItem(
        STOREFRONT_STORAGE_KEY,
        JSON.stringify({
          organizationName: formData.get("organizationName"),
          planKey: plan.key,
          expiresAt: expiresAt.toISOString(),
          purchasedAt: new Date().toISOString(),
        }),
      );
    } catch {
      // The demo can still complete when browser storage is unavailable.
    }

    setSubmitting(true);
    setSuccess(true);
    window.setTimeout(() => router.push("/workspace"), 1200);
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--fg)]">
      <StorefrontHeader />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <Link href="/" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-[var(--fg-muted)] hover:text-[var(--fg)]">
          <IconArrowLeft size={16} /> Về trang chủ
        </Link>
        <PageHeader
          title="Hoàn tất đăng ký"
          subtitle="Tạo hồ sơ doanh nghiệp và chọn phương thức thanh toán phù hợp."
        />

        <form onSubmit={handleSubmit} className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-5">
            <Card panel className="p-5 sm:p-6">
              <div className="mb-5 flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold">Thông tin doanh nghiệp</h2>
                  <p className="mt-1 text-sm text-[var(--fg-muted)]">Dùng thông tin này để khởi tạo workspace.</p>
                </div>
                <Badge tone="brand">Bảo mật</Badge>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Tên tổ chức / doanh nghiệp" htmlFor="organizationName" className="sm:col-span-2">
                  <input id="organizationName" name="organizationName" className="input input-pill" placeholder="Ví dụ: Công ty Minh Anh" autoComplete="organization" required />
                </Field>
                <Field label="Mã số thuế" htmlFor="taxCode">
                  <input id="taxCode" name="taxCode" className="input input-pill" placeholder="Mã số thuế doanh nghiệp" autoComplete="off" required />
                </Field>
                <Field label="Số điện thoại" htmlFor="phone">
                  <input id="phone" name="phone" type="tel" inputMode="tel" className="input input-pill" placeholder="090 123 4567" autoComplete="tel" required />
                </Field>
                <Field label="Email đại diện" htmlFor="email" className="sm:col-span-2">
                  <input id="email" name="email" type="email" className="input input-pill" placeholder="ten@doanhnghiep.vn" autoComplete="email" required />
                </Field>
              </div>
            </Card>

            <Card panel className="p-5 sm:p-6">
              <div className="mb-5">
                <h2 className="text-base font-bold">Phương thức thanh toán</h2>
                <p className="mt-1 text-sm text-[var(--fg-muted)]">Giao dịch được mô phỏng, không phát sinh thanh toán thật.</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className={`flex cursor-pointer items-start gap-3 rounded-[var(--radius-md)] border p-4 transition-colors ${paymentMethod === "qr" ? "border-[var(--brand-400)] bg-[color-mix(in_srgb,var(--brand-500)_10%,transparent)]" : "border-[var(--border)] hover:bg-[var(--surface-hover)]"}`}>
                  <input type="radio" name="paymentMethod" value="qr" checked={paymentMethod === "qr"} onChange={() => setPaymentMethod("qr")} className="mt-1 accent-[var(--brand-500)]" />
                  <span><span className="block text-sm font-semibold">Chuyển khoản QR</span><span className="mt-1 block text-xs text-[var(--fg-subtle)]">Quét mã bằng ứng dụng ngân hàng</span></span>
                </label>
                <label className={`flex cursor-pointer items-start gap-3 rounded-[var(--radius-md)] border p-4 transition-colors ${paymentMethod === "card" ? "border-[var(--brand-400)] bg-[color-mix(in_srgb,var(--brand-500)_10%,transparent)]" : "border-[var(--border)] hover:bg-[var(--surface-hover)]"}`}>
                  <input type="radio" name="paymentMethod" value="card" checked={paymentMethod === "card"} onChange={() => setPaymentMethod("card")} className="mt-1 accent-[var(--brand-500)]" />
                  <span className="flex items-start gap-2"><IconCreditCard size={18} className="mt-0.5 text-[var(--fg-muted)]" /><span><span className="block text-sm font-semibold">Thẻ ngân hàng</span><span className="mt-1 block text-xs text-[var(--fg-subtle)]">Visa, Mastercard hoặc Napas</span></span></span>
                </label>
              </div>

              {paymentMethod === "qr" ? (
                <div className="mt-5 grid items-center gap-5 rounded-[var(--radius-md)] bg-[var(--surface-sunken)] p-4 sm:grid-cols-[1fr_auto] sm:p-5">
                  <div>
                    <p className="text-sm font-bold">Thanh toán qua ngân hàng</p>
                    <dl className="mt-3 space-y-2 text-sm">
                      <div className="flex justify-between gap-4"><dt className="text-[var(--fg-subtle)]">Ngân hàng</dt><dd className="font-semibold">B2B Demo Bank</dd></div>
                      <div className="flex justify-between gap-4"><dt className="text-[var(--fg-subtle)]">Số tài khoản</dt><dd className="font-mono font-semibold">0123 456 789</dd></div>
                      <div className="flex justify-between gap-4"><dt className="text-[var(--fg-subtle)]">Nội dung</dt><dd className="font-mono text-xs font-semibold">B2B {plan.key.toUpperCase()}</dd></div>
                    </dl>
                    <p className="mt-3 text-xs text-[var(--warning)]">Mã QR minh họa, không dùng để chuyển khoản thật.</p>
                  </div>
                  <QrPreview />
                </div>
              ) : (
                <div className="mt-5 grid gap-4 rounded-[var(--radius-md)] bg-[var(--surface-sunken)] p-4 sm:grid-cols-2">
                  <Field label="Tên trên thẻ" htmlFor="cardName" className="sm:col-span-2">
                    <input id="cardName" name="cardName" className="input input-pill" placeholder="NGUYEN VAN A" autoComplete="cc-name" required />
                  </Field>
                  <Field label="Số thẻ" htmlFor="cardNumber" className="sm:col-span-2">
                    <input id="cardNumber" name="cardNumber" inputMode="numeric" autoComplete="cc-number" className="input input-pill" placeholder="0000 0000 0000 0000" required />
                  </Field>
                  <Field label="Ngày hết hạn" htmlFor="cardExpiry">
                    <input id="cardExpiry" name="cardExpiry" autoComplete="cc-exp" className="input input-pill" placeholder="MM/YY" required />
                  </Field>
                  <Field label="Mã bảo mật" htmlFor="cardCvc">
                    <input id="cardCvc" name="cardCvc" inputMode="numeric" autoComplete="cc-csc" className="input input-pill" placeholder="CVC" required />
                  </Field>
                  <p className="text-xs text-[var(--warning)] sm:col-span-2">Chỉ dùng dữ liệu thẻ giả lập. Không nhập thông tin thẻ thật.</p>
                </div>
              )}
            </Card>
          </div>

          <aside className="space-y-4 lg:sticky lg:top-24">
            <Card panel className="overflow-hidden">
              <div className="border-b border-[var(--border)] p-5">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] bg-[color-mix(in_srgb,var(--brand-500)_16%,transparent)] text-[var(--brand-400)]"><IconShield size={20} /></span>
                  <div><p className="text-xs font-semibold uppercase text-[var(--fg-subtle)]">Gói đã chọn</p><p className="mt-0.5 text-lg font-bold">{plan.name}</p></div>
                </div>
              </div>
              <div className="space-y-4 p-5">
                <div className="flex justify-between gap-4 text-sm"><span className="text-[var(--fg-muted)]">Dung lượng lưu trữ</span><span className="font-semibold">{plan.storage}</span></div>
                <div className="flex justify-between gap-4 text-sm"><span className="text-[var(--fg-muted)]">Số thành viên</span><span className="font-semibold">{plan.members} người</span></div>
                <div className="flex justify-between gap-4 text-sm"><span className="text-[var(--fg-muted)]">Chu kỳ</span><span className="font-semibold">Hàng tháng</span></div>
                <div className="border-t border-[var(--border)] pt-4">
                  <div className="flex items-end justify-between gap-4"><span className="text-sm text-[var(--fg-muted)]">Tổng thanh toán</span><span className="text-xl font-bold tabular">{plan.priceLabel}</span></div>
                  <p className="mt-1 text-right text-xs text-[var(--fg-subtle)]">{plan.price > 0 ? "/ tháng, chưa gồm thuế" : "cho tháng đầu tiên"}</p>
                </div>
                <Button type="submit" pill size="lg" className="w-full" disabled={submitting}>
                  {success ? <><IconCheckCircle size={18} /> Đã xác nhận</> : "Xác nhận thanh toán"}
                </Button>
                {success ? <p role="status" className="text-center text-sm font-semibold text-[var(--success)]">Đăng ký thành công. Đang mở workspace…</p> : null}
                <p className="flex items-center justify-center gap-1.5 text-center text-xs text-[var(--fg-subtle)]"><IconShield size={14} /> Thanh toán demo an toàn</p>
              </div>
            </Card>
            <p className="px-2 text-center text-xs leading-relaxed text-[var(--fg-subtle)]">Bằng việc xác nhận, bạn đồng ý với điều khoản sử dụng dịch vụ của B2B Music.</p>
          </aside>
        </form>
      </main>
    </div>
  );
}