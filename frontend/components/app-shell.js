"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  IconBell,
  IconChart,
  IconChevronDown,
  IconChevronRight,
  IconCreditCard,
  IconHome,
  IconLibrary,
  IconLogo,
  IconLogout,
  IconMoon,
  IconPlus,
  IconPlaylist,
  IconSearch,
  IconSettings,
  IconShield,
  IconSun,
  IconUpload,
  IconUsers,
} from "@/components/icons";
import { Avatar, Button } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useTheme } from "@/lib/theme";
import { getRoleConfig, normalizeRole } from "@/lib/roles";

const CLIENT_NAV = [
  { href: "/app", label: "Tổng quan", icon: IconHome, exact: true },
  { href: "/player", label: "Trình phát nhạc", icon: IconPlaylist },
  { href: "/app/library", label: "Thư viện", icon: IconLibrary },
  { href: "/app/playlists", label: "Playlist", icon: IconPlaylist },
  { href: "/app/billing", label: "Gói & thanh toán", icon: IconCreditCard },
  { href: "/app/certificates", label: "Giấy chứng nhận", icon: IconShield },
];

const ARTIST_NAV = [
  { href: "/app/rights", label: "Hồ sơ quyền", icon: IconShield },
  { href: "/app/royalties", label: "Tiền bản quyền", icon: IconCreditCard },
  { href: "/app", label: "Tổng quan", icon: IconHome, exact: true },
  { href: "/app/uploads", label: "Đăng tải nhạc", icon: IconUpload },
  { href: "/app/library", label: "Nhạc của tôi", icon: IconLibrary },
  { href: "/app/settings", label: "Cài đặt", icon: IconSettings },
];

const ADMIN_NAV = [
  { href: "/admin/plans", label: "Gói cấp phép", icon: IconCreditCard },
  { href: "/admin/royalties", label: "Đối soát bản quyền", icon: IconCreditCard },
  { href: "/admin/orders", label: "Đơn hàng cấp phép", icon: IconCreditCard },
  { href: "/admin", label: "Tổng quan duyệt", icon: IconHome, exact: true },
  { href: "/admin/review", label: "Duyệt nội dung", icon: IconLibrary },
  { href: "/admin/certificates", label: "Giấy chứng nhận", icon: IconShield },
];

function NavItem({ item, active }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={`flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-sm font-semibold transition-colors duration-[var(--dur-fast)] ${
        active
          ? "bg-[var(--surface-hover)] text-[var(--fg)]"
          : "text-[var(--fg-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--fg)]"
      }`}
    >
      <Icon size={18} aria-hidden="true" className={active ? "text-[var(--fg)]" : "text-[var(--fg-subtle)]"} />
      {item.label}
      {active ? (
        <span aria-hidden="true" className="ml-auto h-1.5 w-1.5 rounded-full bg-[var(--brand-500)]" />
      ) : null}
    </Link>
  );
}

/* Panel "Your Library" — item bìa tròn theo mẫu Spotify */
function LibraryItem({ title, kind, src }) {
  const [failedSrc, setFailedSrc] = useState(null);
  return (
    <Link
      href={kind === "Artist" ? "/app/library" : "/app/playlists"}
      className="group flex items-center gap-3 rounded-[var(--radius-md)] p-2 transition-colors hover:bg-[var(--surface-hover)]"
    >
      <span
        aria-hidden="true"
        className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--card)] text-[var(--fg-subtle)]"
      >
        {src && src !== failedSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" className="h-full w-full object-cover" loading="lazy" onError={() => setFailedSrc(src)} />
        ) : (
          <IconWaveTile />
        )}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold group-hover:text-[var(--fg)]">{title}</span>
        <span className="block text-xs text-[var(--fg-subtle)]">{kind}</span>
      </span>
    </Link>
  );
}

function IconWaveTile() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 10v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" />
    </svg>
  );
}

function Sidebar({ nav, user, onLogout, libraryItems }) {
  const pathname = usePathname();

  return (
    <aside className="scroll-y row-span-2 hidden flex-col gap-2 bg-[var(--bg-elevated)] p-2 lg:flex">
      {/* Panel 1 — điều hướng */}
      <div className="rounded-[var(--radius-panel)] bg-[var(--surface)] p-3">
        <div className="mb-2 flex h-12 items-center gap-2.5 px-2">
          <Link href="/" aria-label="Về trang chủ" className="flex items-center gap-2.5">
            <IconLogo size={26} />
            <span className="text-[15px] font-medium tracking-normal text-[var(--fg)]">B2B Music</span>
          </Link>
        </div>
        <nav aria-label="Điều hướng" className="space-y-1">
          {nav.map((item) => {
            const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
            return <NavItem key={item.href} item={item} active={active} />;
          })}
        </nav>
      </div>

      {/* Panel 2 — Your Library (chỉ client / artist) */}
      {libraryItems ? (
        <div className="flex-1 overflow-hidden rounded-[var(--radius-panel)] bg-[var(--surface)] p-3">
          <div className="mb-2 flex items-center justify-between px-2">
            <div className="flex items-center gap-2 text-[var(--fg-muted)]">
              <IconLibrary size={18} aria-hidden="true" />
              <p className="text-sm font-medium text-[var(--fg)]">Thư viện của bạn</p>
            </div>
            <div className="flex items-center gap-1 text-[var(--fg-subtle)]">
              <span className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-[var(--surface-hover)]">
                <IconPlus size={15} aria-hidden="true" />
              </span>
              <IconChevronRight size={15} aria-hidden="true" />
            </div>
          </div>
          <div className="space-y-1">
            {libraryItems.map((it) => (
              <LibraryItem key={it.id} title={it.title} kind={it.kind} src={it.src} />
            ))}
          </div>
        </div>
      ) : null}

      {/* Tài khoản */}
      <div className="rounded-[var(--radius-panel)] bg-[var(--surface)] p-3">
        <div className="flex items-center gap-3 px-2 py-1.5">
          <Avatar name={user?.full_name || user?.display_name} size={34} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{user?.full_name || user?.display_name}</p>
            <p className="truncate text-xs text-[var(--fg-subtle)]">{getRoleConfig(user?.role).label}</p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            aria-label="Đăng xuất"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--fg-subtle)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--danger)]"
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
  const role = normalizeRole(user?.role);
  const current = nav.find((n) => (n.exact ? pathname === n.href : pathname.startsWith(n.href)));
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => setMenuOpen(false), [pathname]);

  return (
    <header className="sticky top-0 z-30 flex h-[var(--topbar-h)] items-center gap-3 rounded-b-[var(--radius-panel)] border-b border-[var(--border)] bg-[color-mix(in_srgb,var(--bg)_85%,transparent)] px-4 backdrop-blur-md sm:px-6">
      <button
        type="button"
        onClick={onOpenMobileNav}
        aria-label="Mở menu điều hướng"
        className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--fg-muted)] hover:bg-[var(--surface-hover)] lg:hidden"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>

      <div className="flex items-center gap-2 lg:hidden">
        <IconLogo size={24} aria-hidden="true" />
        <span className="whitespace-nowrap text-sm font-medium">B2B Music</span>
      </div>

      <div className="min-w-0 flex-1">
        <h2 className="truncate text-sm font-medium">{current?.label || "B2B Music"}</h2>
      </div>

      <label className="relative hidden md:block">
        <span className="sr-only">Tìm kiếm trong thư viện</span>
        <IconSearch
          size={15}
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--fg-subtle)]"
        />
        <input
          type="search"
          placeholder="Tìm bản ghi, nghệ sĩ…"
          className="h-9 w-64 rounded-full border border-[var(--border)] bg-[var(--surface)] pl-10 pr-4 text-sm transition-colors placeholder:text-[var(--fg-subtle)] focus:border-[var(--border-focus)] focus:outline-none"
        />
      </label>

      <button
        type="button"
        onClick={toggle}
        aria-label={theme === "dark" ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"}
        className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--fg-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--fg)]"
      >
        {theme === "dark" ? <IconSun size={17} aria-hidden="true" /> : <IconMoon size={17} aria-hidden="true" />}
      </button>

      <button
        type="button"
        aria-label="Thông báo, 3 chưa đọc"
        className="relative flex h-9 w-9 items-center justify-center rounded-full text-[var(--fg-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--fg)]"
      >
        <IconBell size={17} aria-hidden="true" />
        <span className="absolute right-2.5 top-2.5 h-1.5 w-1.5 rounded-full bg-[var(--danger)]" aria-hidden="true" />
      </button>

      <div className="relative">
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          className="flex items-center gap-1.5 rounded-full bg-[var(--surface)] p-1 pr-2.5 transition-colors hover:bg-[var(--surface-hover)]"
        >
          <Avatar name={user?.full_name || user?.display_name} size={28} />
          <IconChevronDown size={13} aria-hidden="true" className="text-[var(--fg-subtle)]" />
          <span className="sr-only">Mở menu tài khoản</span>
        </button>
        {menuOpen ? (
          <div role="menu" className="absolute right-0 top-[calc(100%+8px)] z-40 w-56 overflow-hidden rounded-[var(--radius-lg)] bg-[var(--surface)] p-1 shadow-lg ring-1 ring-[var(--border)]">
            <div className="border-b border-[var(--border)] px-3 py-2.5">
              <p className="truncate text-sm font-semibold">{user?.full_name || user?.display_name}</p>
              <p className="truncate text-xs text-[var(--fg-subtle)]">{user?.email}</p>
            </div>
            <Link href={role === "admin" ? "/admin/plans" : "/app/settings"} role="menuitem" className="mt-1 flex items-center gap-2.5 rounded-[var(--radius-sm)] px-3 py-2 text-sm text-[var(--fg-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--fg)]">
              <IconSettings size={16} aria-hidden="true" />
              {role === "admin" ? "Quản lý gói cấp phép" : "Cài đặt tài khoản"}
            </Link>
            <Link href={role === "admin" ? "/admin/orders" : role === "artist" ? "/app/royalties" : "/app/billing"} role="menuitem" className="flex items-center gap-2.5 rounded-[var(--radius-sm)] px-3 py-2 text-sm text-[var(--fg-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--fg)]">
              <IconCreditCard size={16} aria-hidden="true" />
              {role === "admin" ? "Đơn hàng cấp phép" : role === "artist" ? "Tiền bản quyền" : "Gói & thanh toán"}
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
      <button type="button" aria-label="Đóng menu" onClick={onClose} className="absolute inset-0 bg-black/60" />
      <nav aria-label="Điều hướng di động" className="scroll-y absolute inset-y-0 left-0 w-72 border-r border-[var(--border)] bg-[var(--surface)] p-3">
        <div className="mb-3 flex h-[var(--topbar-h)] items-center gap-2.5 px-2">
          <IconLogo size={26} aria-hidden="true" />
          <span className="text-[15px] font-medium">B2B Music</span>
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
 * AppShell — khung chung cho vùng đã đăng nhập, layout 2 panel kiểu Spotify.
 * `variant="admin"` đổi bộ điều hướng sang khu vực quản trị (ẩn panel thư viện).
 */
export default function AppShell({ children, variant = "b2b", requiresPlayer = false }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [libraryItems, setLibraryItems] = useState(null);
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
      if (userRole !== "admin") router.replace("/app");
    } else if (!["artist", "client"].includes(userRole)) {
      router.replace("/login");
    }
  }, [user, loading, router, variant]);

  /* Lấy 6 track gần nhất để hiện ở panel "Thư viện" (client/artist chỉ) */
  useEffect(() => {
    if (variant === "admin" || !user || userRole === "artist") {
      setLibraryItems(null);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const items = await apiRecentTracks();
        if (!cancelled) setLibraryItems(items);
      } catch {
        if (!cancelled) setLibraryItems([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user, userRole, variant]);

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
        <Sidebar nav={nav} user={user} onLogout={logout} libraryItems={libraryItems} />
        <Topbar nav={nav} user={user} onOpenMobileNav={() => setMobileOpen(true)} />
        <main className={`scroll-y bg-[var(--bg)] ${requiresPlayer ? "pb-[var(--player-h)]" : ""}`}>
          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</div>
        </main>
      </div>
      <MobileNav open={mobileOpen} onClose={() => setMobileOpen(false)} nav={nav} />
    </div>
  );
}

/* Fetch 6 track gần nhất cho panel thư viện */
async function apiRecentTracks() {
  const envelope = await api.get("/api/tracks");
  const tracks = Array.isArray(envelope) ? envelope : envelope?.data || [];
  return tracks.slice(0, 6).map((t) => ({
    id: t.id,
    title: t.title,
    kind: "Bản ghi",
    src: t.thumbnailUrl || t.thumbnail_url,
  }));
}

export { CLIENT_NAV, ARTIST_NAV, ADMIN_NAV };
