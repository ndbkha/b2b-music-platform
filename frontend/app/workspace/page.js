"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import StorefrontHeader from "@/components/storefront-header";
import { Badge, Button, Card, PageHeader, UsageBar } from "@/components/ui";
import { IconArrowRight, IconCheckCircle, IconCreditCard, IconShield, IconUsers } from "@/components/icons";
import { STOREFRONT_PLANS, STOREFRONT_STORAGE_KEY } from "@/lib/storefront";

const DEFAULT_WORKSPACE = {
  organizationName: "Công ty Minh Anh",
  planKey: "starter",
  expiresAt: "2027-11-06T00:00:00.000Z",
};

export default function WorkspacePage() {
  const [workspace, setWorkspace] = useState(DEFAULT_WORKSPACE);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STOREFRONT_STORAGE_KEY);
      if (saved) setWorkspace({ ...DEFAULT_WORKSPACE, ...JSON.parse(saved) });
    } catch {
      setWorkspace(DEFAULT_WORKSPACE);
    }
  }, []);

  const plan = STOREFRONT_PLANS[workspace.planKey] || STOREFRONT_PLANS.starter;
  const usedStorageGb = plan.key === "business" ? 1720 : 184;
  const usedMembers = plan.key === "business" ? 18 : 3;
  const storageValue = plan.key === "business" ? "1,72 TB" : `${usedStorageGb} GB`;
  const expiryLabel = new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date(workspace.expiresAt));

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--fg)]">
      <StorefrontHeader active="workspace" />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <PageHeader
          title="Workspace doanh nghiệp"
          subtitle={workspace.organizationName}
          action={<Badge tone="success"><IconCheckCircle size={14} /> Đang hoạt động</Badge>}
        />

        <section aria-label="Tổng quan gói dịch vụ" className="grid gap-4 md:grid-cols-3">
          <Card panel className="p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-[var(--fg-muted)]">Gói cước đang dùng</p>
              <IconCreditCard size={18} className="text-[var(--brand-400)]" />
            </div>
            <p className="mt-5 text-2xl font-bold">{plan.name}</p>
            <p className="mt-1 text-sm text-[var(--fg-subtle)]">{plan.priceLabel}{plan.price ? " / tháng" : " mỗi tháng"}</p>
          </Card>
          <Card panel className="p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-[var(--fg-muted)]">Ngày hết hạn</p>
              <IconShield size={18} className="text-[var(--brand-400)]" />
            </div>
            <p className="mt-5 text-xl font-bold">{expiryLabel}</p>
            <p className="mt-1 text-sm text-[var(--fg-subtle)]">Gia hạn theo chu kỳ hàng tháng</p>
          </Card>
          <Card panel className="p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-[var(--fg-muted)]">Thành viên</p>
              <IconUsers size={18} className="text-[var(--brand-400)]" />
            </div>
            <p className="mt-5 text-2xl font-bold tabular">{usedMembers}<span className="ml-1 text-base font-medium text-[var(--fg-subtle)]">/ {plan.members}</span></p>
            <p className="mt-1 text-sm text-[var(--fg-subtle)]">Thành viên trong workspace</p>
          </Card>
        </section>

        <section className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <Card panel className="p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><h2 className="text-base font-bold">Mức sử dụng dung lượng</h2><p className="mt-1 text-sm text-[var(--fg-muted)]">Tổng dung lượng nhạc trong thư viện doanh nghiệp</p></div>
              <Badge tone="brand">{storageValue} đã dùng</Badge>
            </div>
            <div className="mt-6">
              <UsageBar value={usedStorageGb} max={plan.storageGb} label="Dung lượng lưu trữ đã sử dụng" />
              <div className="mt-2 flex justify-between text-xs text-[var(--fg-subtle)]"><span>{storageValue}</span><span>{plan.storage} tổng dung lượng</span></div>
            </div>
            <div className="mt-7 border-t border-[var(--border)] pt-5">
              <div className="flex items-center justify-between gap-4"><div><p className="text-sm font-semibold">Mức sử dụng thành viên</p><p className="mt-1 text-xs text-[var(--fg-subtle)]">{usedMembers} trong {plan.members} chỗ</p></div><span className="font-mono text-sm font-semibold">{Math.round((usedMembers / plan.members) * 100)}%</span></div>
              <div className="mt-3"><UsageBar value={usedMembers} max={plan.members} label="Số thành viên đã sử dụng" /></div>
            </div>
          </Card>
          <Card panel className="flex flex-col justify-between gap-6 p-5 sm:p-6">
            <div>
              <span className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] bg-[color-mix(in_srgb,var(--success)_14%,transparent)] text-[var(--success)]"><IconShield size={20} /></span>
              <h2 className="mt-4 text-base font-bold">Giấy chứng nhận bản quyền</h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--fg-muted)]">Tra cứu và tải chứng nhận quyền sử dụng nhạc đã cấp cho doanh nghiệp.</p>
            </div>
            <Button as={Link} href="/workspace/certificates" pill variant="secondary" className="w-full justify-between">
              Mở Kho Giấy Chứng Nhận <IconArrowRight size={17} />
            </Button>
          </Card>
        </section>

        <p className="mt-5 text-xs text-[var(--fg-subtle)]">Thông tin sử dụng trên trang này là dữ liệu minh họa cho storefront.</p>
      </main>
    </div>
  );
}