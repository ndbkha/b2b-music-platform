"use client";

import Link from "next/link";
import { useState } from "react";
import { IconPlay, IconPause, IconWave } from "@/components/icons";

/* Hash đơn giản, SSR an toàn (không Math.random) */
function hueFrom(seed) {
  let h = 0;
  for (let i = 0; i < seed.length; i += 1) h = (h * 31 + seed.charCodeAt(i)) % 360;
  return h;
}

function gradient(seed, size = 96) {
  const h1 = hueFrom(seed);
  const h2 = (h1 + 70) % 360;
  return `linear-gradient(135deg, hsl(${h1} 65% 28%), hsl(${h2} 70% 18%))`;
}

/**
 * Cover — ảnh bìa vuông. Có `src` thì render <img>, không thì gradient
 * deterministic theo tên + icon sóng mờ.
 */
export function Cover({ src, title = "", size = 96, rounded = "md", className = "" }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const radius = rounded === "full" ? "9999px" : "8px";
  const style = { width: size, height: size, borderRadius: radius };
  if (src && src !== failedSrc) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={title ? `Bìa ${title}` : ""}
        style={style}
        className={`shrink-0 object-cover ${className}`}
        loading="lazy"
        onError={() => setFailedSrc(src)}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      style={{ ...style, background: gradient(title || "B2B Music") }}
      className={`flex shrink-0 items-center justify-center ${className}`}
    >
      <IconWave size={Math.max(16, size * 0.3)} className="opacity-40 text-white/70" />
    </span>
  );
}

/**
 * AlbumCard — card album theo mẫu Spotify: nền var(--card), ảnh bìa,
 * nút play tròn hiện khi hover. `subtitle` dưới tiêu đề (nghệ sĩ/thông tin).
 */
export function AlbumCard({
  title,
  subtitle,
  src,
  size = 224,
  onPlay,
  footer,
  href,
}) {
  const inner = (
    <>
      <div className="relative">
        <Cover src={src} title={title} size={size} rounded="md" />
        {onPlay ? (
          <button
            type="button"
            onClick={onPlay}
            aria-label={`Phát ${title}`}
            className="absolute bottom-2 right-2 flex h-11 w-11 translate-y-1 items-center justify-center rounded-full bg-[var(--brand-500)] text-[var(--fg-inverse)] opacity-0 shadow-lg transition-[transform,opacity] duration-[var(--dur-base)] group-hover/card:translate-y-0 group-hover/card:opacity-100"
          >
            <IconPlay size={20} aria-hidden="true" />
          </button>
        ) : null}
      </div>
      <div className="mt-3 min-w-0">
        <p className="truncate text-base font-medium">{title}</p>
        {subtitle ? (
          <p className="mt-1 truncate text-xs text-[var(--fg-muted)]">{subtitle}</p>
        ) : null}
        {footer ? <div className="mt-2 text-xs text-[var(--fg-subtle)]">{footer}</div> : null}
      </div>
    </>
  );

  if (href) {
    return (
      <Link href={href} className="card-album group/card block">
        {inner}
      </Link>
    );
  }
  return (
    <div className="card-album group/card">
      {inner}
    </div>
  );
}

/** PlayButton nổi — dùng cho section KPI / tile */
export function FloatingPlay({ onPlay, label, active = false }) {
  return (
    <button
      type="button"
      onClick={onPlay}
      aria-label={label}
      className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--brand-500)] text-[var(--fg-inverse)] shadow-lg transition-transform duration-[var(--dur-fast)] active:scale-95"
    >
      {active ? <IconPause size={18} /> : <IconPlay size={18} />}
    </button>
  );
}
