"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  IconBell,
  IconChart,
  IconChevronDown,
  IconCreditCard,
  IconHome,
  IconLibrary,
  IconLogo,
  IconLogout,
  IconMoon,
  IconPlaylist,
  IconSearch,
  IconSettings,
  IconSun,
  IconUpload,
  IconUsers,
} from "@/components/icons";
import { Avatar, Button } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { useTheme } from "@/lib/theme";
import { getRoleConfig, normalizeRole } from "@/lib/roles";

const CLIENT_NAV = [
  { href: "/app", label: "Tổng quan", icon: IconHome, exact: true },
  { href: "/player", label: "Trình phát nhạc", icon: IconPlaylist },
  { href: "/app/library", label: "Thư viện", icon: IconLibrary },
  { href: "/app/playlists", label: "Playlist", icon: IconPlaylist },
  { href: "/app/billing", label: "Gói & thanh toán", icon: IconCreditCard },
];

const ARTIST_NAV = [
  { href: "/app", label: "Tổng quan", icon: IconHome, exact: true },
  { href: "/app/uploads", label: "Đăng tải nhạc", icon: IconUpload },
  { href: "/app/library", label: "Nhạc của tôi", icon: IconLibrary },
  { href: "/app/settings", label: "Cài đặt", icon: IconSettings },
];

const ADMIN_NAV = [
  { href: "/admin", label: "Tổng quan duyệt", icon: IconHome, exact: true },
  { href: "/admin/review", label: "Duyệt nội dung", icon: IconLibrary },
  { href: "/admin/users", label: "Người dùng", icon: IconUsers },
  { href: "/admin/reports", label: "Báo cáo", icon: IconChart },
  { href: "/admin/settings", label: "Cài đặt hệ thống", icon: IconSettings },
];

function NavItem({ item, active }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={`group flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-sm font-semibold transition-colors duration-[var(--dur-fast)] ${
        active
          ? "bg-[color-mix(in_srgb,var(--brand-500)_16%,transparent)] text-[var(--fg)]"
          : "text-[var(--fg-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--fg)]"
      }`}
    >
      <Icon
        size={18}
        aria-hidden="true"
        className={active ? "text-[var(--brand-400)]" : "text-[var(--fg-subtle)] group-hover:text-[var(--fg-muted)]"}
      />
      {item.label}
      {active ? (
        <span aria-hidden="true" className="ml-auto h-1.5 w-1.5 rounded-full bg-[var(--brand-500)]" />
      ) : null}
    </Link>
  );
}

function Sidebar({ nav, user, onLogout }) {
  const pathname = usePathname();

  return (
    <aside className="scroll-y row-span-2 hidden flex-col border-r border-[var(--border)] bg-[var(--bg-elevated)] lg:flex">
      <div className="flex h-[var(--topbar-h)] shrink-0 items-center gap-2.5 px-5">
        <Link href="/" aria-label="Về trang chủ" className="flex items-center gap-2.5">
          <IconLogo size={28} />
          <span className="text-[15px] font-bold tracking-tight">B2B Music</span>
        </Link>
      </div>

      <nav aria-label="Điều hướng" className="flex-1 space-y-1 px-3 py-4">
        {nav.map((item) => {
          const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
          return <NavItem key={item.href} item={item} active={active} />;
        })}
      </nav>

      <div className="shrink-0 border-t border-[var(--border)] p-3">
        <div className="flex items-center gap-3 rounded-[var(--radius-md)] px-2 py-2">
          <Avatar name={user?.display_name} size={34} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{user?.display_name}</p>
            <p className="truncate text-xs text-[var(--fg-subtle)]">
              {getRoleConfig(user?.role).label}
            </p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            aria-label="Đăng xuất"
            className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] text-[var(--fg-subtle)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--danger)]"
          >
            <IconLogout size={17} aria-hidden="true" />
          </button>
        </div>
      </div>
    </aside>
  );
}

function Topbar({ nav, user, onOpenMobileNav }) {
  const pathname = usePathname();
  const { theme, toggle } = useTheme();
  const current = nav.find((n) => (n.exact ? pathname === n.href : pathname.startsWith(n.href)));
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => setMenuOpen(false), [pathname]);

  return (
    <header className="sticky top-0 z-30 flex h-[var(--topbar-h)] items-center gap-3 border-b border-[var(--border)] bg-[color-mix(in_srgb,var(--bg)_85%,transparent)] px-4 backdrop-blur-md sm:px-6">
      <button
        type="button"
        onClick={onOpenMobileNav}
        aria-label="Mở menu điều hướng"
        className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] text-[var(--fg-muted)] hover:bg-[var(--surface-hover)] lg:hidden"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>

      <div className="min-w-0 flex-1">
        <h2 className="truncate text-sm font-bold">{current?.label || "B2B Music"}</h2>
      </div>

      <label className="relative hidden md:block">
        <span className="sr-only">Tìm kiếm trong thư viện</span>
        <IconSearch
          size={16}
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--fg-subtle)]"
        />
        <input
          type="search"
          placeholder="Tìm bản ghi…"
          className="h-9 w-64 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] pl-9 pr-3 text-sm transition-colors placeholder:text-[var(--fg-subtle)] focus:border-[var(--border-focus)] focus:outline-none"
        />
      </label>

      <button
        type="button"
        onClick={toggle}
        aria-label={theme === "dark" ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"}
        className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] text-[var(--fg-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--fg)]"
      >
        {theme === "dark" ? <IconSun size={18} aria-hidden="true" /> : <IconMoon size={18} aria-hidden="true" />}
      </button>

      <button
        type="button"
        aria-label="Thông báo, 3 chưa đọc"
        className="relative flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] text-[var(--fg-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--fg)]"
      >
        <IconBell size={18} aria-hidden="true" />
        <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[var(--danger)]" aria-hidden="true" />
      </button>

      <div className="relative">
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          className="flex items-center gap-1.5 rounded-[var(--radius-md)] p-1 transition-colors hover:bg-[var(--surface-hover)]"
        >
          <Avatar name={user?.display_name} size={30} />
          <IconChevronDown size={14} aria-hidden="true" className="text-[var(--fg-subtle)]" />
          <span className="sr-only">Mở menu tài khoản</span>
        </button>
        {menuOpen ? (
          <div
            role="menu"
            className="card absolute right-0 top-[calc(100%+8px)] z-40 w-56 overflow-hidden p-1 shadow-md"
          >
            <div className="border-b border-[var(--border)] px-3 py-2.5">
              <p className="truncate text-sm font-semibold">{user?.display_name}</p>
              <p className="truncate text-xs text-[var(--fg-subtle)]">{user?.email}</p>
            </div>
            <Link
              href="/app/settings"
              role="menuitem"
              className="mt-1 flex items-center gap-2.5 rounded-[var(--radius-sm)] px-3 py-2 text-sm text-[var(--fg-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--fg)]"
            >
              <IconSettings size={16} aria-hidden="true" />
              Cài đặt tài khoản
            </Link>
            <Link
              href="/app/billing"
              role="menuitem"
              className="flex items-center gap-2.5 rounded-[var(--radius-sm)] px-3 py-2 text-sm text-[var(--fg-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--fg)]"
            >
              <IconCreditCard size={16} aria-hidden="true" />
              Gói & thanh toán
            </Link>
          </div>
        ) : null}
      </div>
    </header>
  );
}

function MobileNav({ open, onClose, nav }) {
  const pathname = usePathname();
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <button
        type="button"
        aria-label="Đóng menu"
        onClick={onClose}
        className="absolute inset-0 bg-black/60"
      />
      <nav
        aria-label="Điều hướng di động"
        className="scroll-y absolute inset-y-0 left-0 w-72 border-r border-[var(--border)] bg-[var(--bg-elevated)] p-3"
      >
        <div className="mb-3 flex h-[var(--topbar-h)] items-center gap-2.5 px-2">
          <IconLogo size={28} aria-hidden="true" />
          <span className="text-[15px] font-bold">B2B Music</span>
        </div>
        {nav.map((item) => {
          const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
          return (
            <div key={item.href} onClick={onClose}>
              <NavItem item={item} active={active} />
            </div>
          );
        })}
      </nav>
    </div>
  );
}

/**
 * AppShell — khung chung cho vùng đã đăng nhập.
 * `variant="admin"` đổi bộ điều hướng sang khu vực quản trị.
 */
export default function AppShell({ children, variant = "b2b", requiresPlayer = false }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const userRole = normalizeRole(user?.role);

  const nav =
    variant === "admin"
      ? ADMIN_NAV
      : userRole === "artist"
        ? ARTIST_NAV
        : CLIENT_NAV;

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace(`/login?next=${encodeURIComponent(window.location.pathname)}`);
    } else if (variant === "admin") {
      // Chỉ quản trị viên hệ thống được vào khu vực admin
      if (userRole !== "admin") router.replace("/app");
    } else if (!["artist", "client"].includes(userRole)) {
      router.replace("/login");
    }
  }, [user, loading, router, variant]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg)]">
        <div className="flex flex-col items-center gap-3">
          <div className="skeleton h-10 w-10 rounded-full" />
          <p className="text-sm text-[var(--fg-subtle)]">Đang tải không gian làm việc…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--fg)]">
      <div className="shell">
        <Sidebar nav={nav} user={user} onLogout={logout} />
        <Topbar nav={nav} user={user} onOpenMobileNav={() => setMobileOpen(true)} />
        <main
          className={`scroll-y bg-[var(--bg)] ${requiresPlayer ? "pb-[var(--player-h)]" : ""}`}
        >
          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</div>
        </main>
      </div>
      <MobileNav open={mobileOpen} onClose={() => setMobileOpen(false)} nav={nav} />
    </div>
  );
}

export { CLIENT_NAV, ARTIST_NAV, ADMIN_NAV };
