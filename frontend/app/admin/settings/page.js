"use client";

import { Card, PageHeader } from "@/components/ui";

const SETTINGS = [
  {
    title: "Quy trình duyệt nội dung",
    body: "Bản ghi mới từ tổ chức phải được duyệt trước khi hiển thị trong thư viện chung.",
    control: (
      <label className="flex cursor-pointer items-center gap-2.5 text-sm">
        <input
          type="checkbox"
          defaultChecked
          className="h-4 w-4 cursor-pointer rounded border-[var(--border-strong)] accent-[var(--brand-500)]"
        />
        <span className="text-[var(--fg-muted)]">Bắt buộc duyệt</span>
      </label>
    ),
  },
  {
    title: "Giới hạn dung lượng mặc định",
    body: "Áp dụng cho tổ chức mới khi gói không ghi đè giá trị riêng.",
    control: (
      <select className="select w-40" defaultValue="500">
        <option value="100">100 GB</option>
        <option value="500">500 GB</option>
        <option value="1000">1 TB</option>
        <option value="5000">5 TB</option>
      </select>
    ),
  },
  {
    title: "Tự động khoá tài khoản không hoạt động",
    body: "Khoá tài khoản không đăng nhập trong 90 ngày.",
    control: (
      <label className="flex cursor-pointer items-center gap-2.5 text-sm">
        <input
          type="checkbox"
          className="h-4 w-4 cursor-pointer rounded border-[var(--border-strong)] accent-[var(--brand-500)]"
        />
        <span className="text-[var(--fg-muted)]">Bật</span>
      </label>
    ),
  },
  {
    title: "Gửi báo cáo định kỳ",
    body: "Ảnh chụp số liệu sử dụng gửi tới quản trị viên hệ thống mỗi tháng.",
    control: (
      <select className="select w-40" defaultValue="monthly">
        <option value="weekly">Hằng tuần</option>
        <option value="monthly">Hằng tháng</option>
        <option value="never">Không gửi</option>
      </select>
    ),
  },
];

export default function AdminSettingsPage() {
  return (
    <>
      <PageHeader
        title="Cài đặt hệ thống"
        subtitle="Các quy tắc mặc định áp dụng cho toàn bộ tổ chức trên nền tảng."
      />

      <Card panel>
        <ul className="divide-y divide-[var(--border)]">
          {SETTINGS.map((s) => (
            <li
              key={s.title}
              className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="font-semibold">{s.title}</p>
                <p className="mt-0.5 text-sm text-[var(--fg-muted)]">{s.body}</p>
              </div>
              <div className="shrink-0">{s.control}</div>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
