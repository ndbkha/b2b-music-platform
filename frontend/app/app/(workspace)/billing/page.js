"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Badge, Button, Card, PageHeader, UsageBar } from "@/components/ui";
import { IconAlert, IconCheck, IconCreditCard } from "@/components/icons";

function formatVND(cents) {
  if (!cents) return "0đ";
  return `${(cents / 100).toLocaleString("vi-VN")}đ`;
}

const STATUS_LABEL = {
  active: { label: "Đang hoạt động", tone: "success" },
  trialing: { label: "Dùng thử", tone: "info" },
  past_due: { label: "Cần thanh toán", tone: "warning" },
  canceled: { label: "Đã huỷ", tone: "danger" },
};

export default function BillingPage() {
  const [plans, setPlans] = useState([]);
  const [subscription, setSubscription] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [changingPlan, setChangingPlan] = useState(null);
  const [planMessage, setPlanMessage] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [p, s] = await Promise.allSettled([
        api.get("/api/plans"),
        api.get("/api/billing/subscription"),
      ]);
      if (cancelled) return;
      if (p.status === "fulfilled") setPlans(p.value);
      if (s.status === "fulfilled") setSubscription(s.value);
      else setError("Không tải được thông tin gói dịch vụ.");
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function changePlan(plan) {
    if (plan.code === "enterprise" || plan.code === subscription?.plan_code) return;
    setChangingPlan(plan.code);
    setPlanMessage(null);
    setError(null);
    try {
      await api.patch("/api/billing/subscription", { plan_code: plan.code });
      const updated = await api.get("/api/billing/subscription");
      setSubscription(updated);
      setPlanMessage(`Đã chuyển sang gói ${plan.name}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setChangingPlan(null);
    }
  }

  const usage = subscription?.usage;
  const storagePct = subscription?.storage_limit_bytes
    ? (Number(usage?.storage_used || 0) / subscription.storage_limit_bytes) * 100
    : 0;
  const memberPct = subscription?.member_limit && subscription.member_limit > 0
    ? (Number(usage?.member_count || 0) / subscription.member_limit) * 100
    : 0;
  const status = STATUS_LABEL[subscription?.status] ?? STATUS_LABEL.active;

  return (
    <>
      <PageHeader
        title="Gói & thanh toán"
        subtitle="Gói hiện tại, mức sử dụng và lịch sử hoá đơn của tổ chức."
      />

      {error ? (
        <div role="alert" className="mb-5 flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[color-mix(in_srgb,var(--danger)_40%,transparent)] bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] p-3 text-sm text-[var(--danger)]">
          <IconAlert size={18} className="mt-px shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      {loading ? (
        <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
          <div className="skeleton h-64 w-full" />
          <div className="skeleton h-64 w-full" />
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
          <div className="space-y-5">
            {/* Gói hiện tại */}
            <Card panel className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--fg-subtle)]">
                    Gói hiện tại
                  </p>
                  <h2 className="mt-1 text-2xl font-bold">{subscription?.plan_name || "—"}</h2>
                </div>
                <Badge tone={status.tone}>{status.label}</Badge>
              </div>
              <p className="mt-2 text-sm text-[var(--fg-muted)]">
                {subscription
                  ? `Chu kỳ hiện tại kết thúc ${
                      subscription.current_period_end
                        ? new Date(subscription.current_period_end).toLocaleDateString("vi-VN")
                        : "—"
                    }`
                  : "Chưa có gói đăng ký."}
              </p>
              {subscription?.price_cents ? (
                <p className="mt-4 flex items-baseline gap-1.5">
                  <span className="text-3xl font-bold tracking-tight">
                    {formatVND(subscription.price_cents)}
                  </span>
                  <span className="text-sm text-[var(--fg-subtle)]">
                    /{subscription.billing_period === "yearly" ? "năm" : "tháng"}
                  </span>
                </p>
              ) : null}
              <div className="mt-6 flex flex-wrap gap-2">
                <Button pill
                  as="a"
                  href="mailto:sales@b2bmusic.local?subject=Y%C3%AAu%20c%E1%BA%A7u%20n%C3%A2ng%20c%E1%BA%A5p%20g%C3%B3i"
                  variant="primary"
                >
                  Nâng cấp gói
                </Button>
                <Button pill
                  as="a"
                  href="mailto:billing@b2bmusic.local?subject=Qu%E1%BA%A3n%20l%C3%BD%20ph%C6%B0%C6%A1ng%20th%E1%BB%A9c%20thanh%20to%C3%A1n"
                  variant="secondary"
                >
                  Quản lý phương thức thanh toán
                </Button>
              </div>
            </Card>
            {planMessage ? <p role="status" className="text-sm text-[var(--success)]">{planMessage}</p> : null}

            {/* Các gói khác */}
            <div>
              <h2 className="text-base font-bold">Các gói khác</h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                {plans.map((plan) => {
                  const current = plan.code === subscription?.plan_code;
                  return (
                    <Card panel key={plan.code} className={`p-5 ${current ? "ring-1 ring-[var(--brand-500)]" : ""}`}>
                      <div className="flex items-center justify-between">
                        <h3 className="font-bold">{plan.name}</h3>
                        {current ? <Badge tone="brand">Hiện tại</Badge> : null}
                      </div>
                      <p className="mt-3 flex items-baseline gap-1">
                        <span className="text-xl font-bold">
                          {plan.code === "enterprise"
                            ? "Liên hệ"
                            : plan.price_cents
                              ? formatVND(plan.price_cents)
                              : "Miễn phí"}
                        </span>
                        {plan.code !== "enterprise" ? (
                          <span className="text-xs text-[var(--fg-subtle)]">/tháng</span>
                        ) : null}
                      </p>
                      <ul className="mt-3 space-y-1.5">
                        {(plan.features || []).map((f) => (
                          <li key={f} className="flex items-start gap-2 text-xs text-[var(--fg-muted)]">
                            <IconCheck size={13} className="mt-0.5 shrink-0 text-[var(--success)]" aria-hidden="true" />
                            {f}
                          </li>
                        ))}
                      </ul>
                      <Button pill
                        variant={current ? "ghost" : "secondary"}
                        size="sm"
                        className="mt-4 w-full"
                        disabled={current || changingPlan !== null}
                        onClick={() => changePlan(plan)}
                      >
                        {changingPlan === plan.code
                          ? "Đang cập nhật…"
                          : current
                            ? "Gói đang dùng"
                            : plan.code === "enterprise"
                              ? "Liên hệ sales"
                              : "Chọn gói này"}
                      </Button>
                    </Card>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="space-y-5">
            {/* Mức sử dụng */}
            <Card panel className="p-5">
              <h2 className="text-base font-bold">Mức sử dụng</h2>
              <div className="mt-5 space-y-5">
                <div>
                  <div className="flex items-baseline justify-between text-sm">
                    <span className="text-[var(--fg-muted)]">Dung lượng lưu trữ</span>
                    <span className="tabular font-semibold">
                      {(Number(usage?.storage_used || 0) / 1024 ** 3).toFixed(1)} /{" "}
                      {subscription ? (subscription.storage_limit_bytes / 1024 ** 4).toFixed(0) : 0} TB
                    </span>
                  </div>
                  <div className="mt-2">
                    <UsageBar value={storagePct} tone={storagePct > 90 ? "danger" : "brand"} label="Dung lượng đã dùng" />
                  </div>
                </div>
                <div>
                  <div className="flex items-baseline justify-between text-sm">
                    <span className="text-[var(--fg-muted)]">Thành viên</span>
                    <span className="tabular font-semibold">
                      {usage?.member_count ?? 0} /{" "}
                      {subscription?.member_limit > 0 ? subscription.member_limit : "∞"}
                    </span>
                  </div>
                  <div className="mt-2">
                    <UsageBar value={memberPct} tone={memberPct > 90 ? "warning" : "brand"} label="Số thành viên" />
                  </div>
                </div>
              </div>
            </Card>

            {/* Phương thức thanh toán */}
            <Card panel className="p-5">
              <h2 className="text-base font-bold">Phương thức thanh toán</h2>
              {subscription ? (
                <div className="mt-4 flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--border)] p-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-[var(--surface-hover)] text-[var(--fg-muted)]">
                    <IconCreditCard size={17} aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">Visa kết thúc 4242</p>
                    <p className="text-xs text-[var(--fg-subtle)]">Hết hạn 09/28</p>
                  </div>
                  <Button pill
                    as="a"
                    variant="ghost"
                    size="sm"
                    href="mailto:billing@b2bmusic.local?subject=Thay%20%C4%91%E1%BB%95i%20ph%C6%B0%C6%A1ng%20th%E1%BB%A9c%20thanh%20to%C3%A1n"
                  >
                    Đổi
                  </Button>
                </div>
              ) : (
                <p className="mt-3 text-sm text-[var(--fg-muted)]">Chưa có phương thức thanh toán.</p>
              )}
            </Card>

            {/* Hoá đơn gần nhất */}
            <Card panel>
              <div className="border-b border-[var(--border)] px-5 py-4">
                <h2 className="text-base font-bold">Hoá đơn gần đây</h2>
              </div>
              <ul className="divide-y divide-[var(--border)]">
                {[
                  ["01/06/2026", "Business — tháng 6", "1.490.000đ", "success"],
                  ["01/05/2026", "Business — tháng 5", "1.490.000đ", "success"],
                  ["01/04/2026", "Business — tháng 4", "1.490.000đ", "success"],
                ].map(([date, label, amount, tone]) => (
                  <li key={date} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div>
                      <p className="text-sm font-semibold">{label}</p>
                      <p className="text-xs text-[var(--fg-subtle)]">{date}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="tabular text-sm font-semibold">{amount}</span>
                      <Badge tone={tone}>Đã thanh toán</Badge>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </div>
      )}
    </>
  );
}
