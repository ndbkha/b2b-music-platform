import Link from "next/link";
import { IconLogo } from "@/components/icons";

const NAV_ITEMS = [
  { href: "/catalog", label: "Danh mục ủy quyền", key: "catalog" },
  { href: "/pricing", label: "Bảng giá", key: "pricing" },
  { href: "/app/certificates", label: "Kho chứng nhận", key: "certificates" },
];

export default function StorefrontHeader({ active }) {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[color-mix(in_srgb,var(--bg)_88%,transparent)] backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-5 px-4 sm:px-6">
        <Link href="/" aria-label="B2B Music - Trang chủ" className="flex shrink-0 items-center gap-2.5">
          <IconLogo size={28} />
          <span className="text-[15px] font-bold">B2B Music</span>
        </Link>
        <nav aria-label="Điều hướng storefront" className="flex items-center gap-1 sm:gap-2">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.key}
              href={item.href}
              aria-current={active === item.key ? "page" : undefined}
              className={`rounded-full px-3 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                active === item.key
                  ? "bg-[var(--surface-hover)] text-[var(--fg)]"
                  : "text-[var(--fg-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--fg)]"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}