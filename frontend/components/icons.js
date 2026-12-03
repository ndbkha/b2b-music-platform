/**
 * Icon set nội bộ — inline SVG, không phụ thuộc thư viện ngoài.
 * Quy ước: mọi icon mặc định aria-hidden. Khi icon là nội dung duy nhất
 * của một control, caller phải truyền `title` để sinh <title> cho screen reader.
 */

const base = {
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};

function Svg({ title, children, size = 20, ...rest }) {
  return (
    <svg
      {...base}
      {...rest}
      width={size}
      height={size}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : "true"}
      focusable="false"
    >
      {title ? <title>{title}</title> : null}
      {children}
    </svg>
  );
}

export function IconPlay({ title, ...p }) {
  return (
    <Svg title={title} {...p}>
      <path d="M7 4.5v15l12-7.5-12-7.5Z" fill="currentColor" stroke="none" />
    </Svg>
  );
}

export function IconPause({ title, ...p }) {
  return (
    <Svg title={title} {...p}>
      <rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none" />
      <rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none" />
    </Svg>
  );
}

export function IconSkipBack({ title, ...p }) {
  return (
    <Svg title={title} {...p}>
      <path d="M19 20 9 12l10-8v16Z" fill="currentColor" stroke="none" />
      <path d="M5 4v16" />
    </Svg>
  );
}

export function IconSkipForward({ title, ...p }) {
  return (
    <Svg title={title} {...p}>
      <path d="M5 4l10 8-10 8V4Z" fill="currentColor" stroke="none" />
      <path d="M19 4v16" />
    </Svg>
  );
}

export function IconShuffle({ title, ...p }) {
  return (
    <Svg title={title} {...p}>
      <path d="M3 7h3c5 0 7 10 12 10h3M18 14l3 3-3 3M3 17h3c2 0 3.5-1.5 5-4M18 4l3 3-3 3" />
    </Svg>
  );
}

export function IconVolume({ title, ...p }) {
  return (
    <Svg title={title} {...p}>
      <path d="M11 5 6 9H3v6h3l5 4V5Z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7" />
      <path d="M18.5 5.5a9 9 0 0 1 0 13" />
    </Svg>
  );
}

export function IconVolumeMute({ title, ...p }) {
  return (
    <Svg title={title} {...p}>
      <path d="M11 5 6 9H3v6h3l5 4V5Z" />
      <path d="m16 9 5 6M21 9l-5 6" />
    </Svg>
  );
}

export function IconWave({ title, ...p }) {
  return (
    <Svg title={title} {...p}>
      <path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 11v2" />
    </Svg>
  );
}

export function IconHome({ title, ...p }) {
  return (
    <Svg title={title} {...p}>
      <path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-9Z" />
      <path d="M9 21v-8h6v8" />
    </Svg>
  );
}

export function IconLibrary({ title, ...p }) {
  return (
    <Svg title={title} {...p}>
      <path d="M4 4v16M9 4v16" />
      <path d="m14 5 5 15" />
      <circle cx="14" cy="5" r="2" fill="currentColor" stroke="none" />
    </Svg>
  );
}

export function IconPlaylist({ title, ...p }) {
  return (
    <Svg title={title} {...p}>
      <path d="M4 6h11M4 11h11M4 16h7" />
      <circle cx="18" cy="16" r="3" />
      <path d="M21 16V7l-3 1" />
    </Svg>
  );
}

export function IconUpload({ title, ...p }) {
  return (
    <Svg title={title} {...p}>
      <path d="M12 16V4" />
      <path d="m7 9 5-5 5 5" />
      <path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
    </Svg>
  );
}

export function IconUsers({ title, ...p }) {
  return (
    <Svg title={title} {...p}>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20a6.5 6.5 0 0 1 13 0" />
      <path d="M16 5.5a3.5 3.5 0 0 1 0 6.5" />
      <path d="M18 14.5a6 6 0 0 1 3.5 5.5" />
    </Svg>
  );
}

export function IconCreditCard({ title, ...p }) {
  return (
    <Svg title={title} {...p}>
      <rect x="2.5" y="5" width="19" height="14" rx="2.5" />
      <path d="M2.5 10h19" />
      <path d="M6 15h4" />
    </Svg>
  );
}

export function IconChart({ title, ...p }) {
  return (
    <Svg title={title} {...p}>
      <path d="M4 20V4" />
      <path d="M4 20h16" />
      <path d="m7 15 3.5-4 3 2.5L20 7" />
    </Svg>
  );
}

export function IconSettings({ title, ...p }) {
  return (
    <Svg title={title} {...p}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.6 1.6 0 0 0 .32 1.77l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.6 1.6 0 0 0-1.77-.32 1.6 1.6 0 0 0-.97 1.47V21a2 2 0 1 1-4 0v-.1A1.6 1.6 0 0 0 9.1 19.4a1.6 1.6 0 0 0-1.77.32l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.6 1.6 0 0 0 4.82 15a1.6 1.6 0 0 0-1.47-.97H3a2 2 0 1 1 0-4h.1A1.6 1.6 0 0 0 4.6 9.1a1.6 1.6 0 0 0-.32-1.77l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.6 1.6 0 0 0 9 4.82h.08A1.6 1.6 0 0 0 10 3.35V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 .97 1.47 1.6 1.6 0 0 0 1.77-.32l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.6 1.6 0 0 0 19.18 9v.08a1.6 1.6 0 0 0 1.47.92H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5.97Z" />
    </Svg>
  );
}

export function IconSearch({ title, ...p }) {
  return (
    <Svg title={title} {...p}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </Svg>
  );
}

export function IconBell({ title, ...p }) {
  return (
    <Svg title={title} {...p}>
      <path d="M18 8a6 6 0 1 0-12 0c0 6-2 7-2 7h16s-2-1-2-7" />
      <path d="M13.7 20a2 2 0 0 1-3.4 0" />
    </Svg>
  );
}

export function IconCheck({ title, ...p }) {
  return (
    <Svg title={title} {...p}>
      <path d="m5 13 4.5 4.5L19 7" />
    </Svg>
  );
}

export function IconCheckCircle({ title, ...p }) {
  return (
    <Svg title={title} {...p}>
      <circle cx="12" cy="12" r="9" />
      <path d="m8 12 3 3 5-5.5" />
    </Svg>
  );
}

export function IconX({ title, ...p }) {
  return (
    <Svg title={title} {...p}>
      <path d="m6 6 12 12M18 6 6 18" />
    </Svg>
  );
}

export function IconAlert({ title, ...p }) {
  return (
    <Svg title={title} {...p}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5v5" />
      <path d="M12 16.2v.3" />
    </Svg>
  );
}

export function IconInfo({ title, ...p }) {
  return (
    <Svg title={title} {...p}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5.5" />
      <path d="M12 7.7v.3" />
    </Svg>
  );
}

export function IconPlus({ title, ...p }) {
  return (
    <Svg title={title} {...p}>
      <path d="M12 5v14M5 12h14" />
    </Svg>
  );
}

export function IconTrash({ title, ...p }) {
  return (
    <Svg title={title} {...p}>
      <path d="M4 7h16" />
      <path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
      <path d="M6 7v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7" />
      <path d="M10 11v6M14 11v6" />
    </Svg>
  );
}

export function IconMore({ title, ...p }) {
  return (
    <Svg title={title} {...p}>
      <circle cx="5" cy="12" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="19" cy="12" r="1.6" fill="currentColor" stroke="none" />
    </Svg>
  );
}

export function IconChevronDown({ title, ...p }) {
  return (
    <Svg title={title} {...p}>
      <path d="m6 9 6 6 6-6" />
    </Svg>
  );
}

export function IconChevronRight({ title, ...p }) {
  return (
    <Svg title={title} {...p}>
      <path d="m9 6 6 6-6 6" />
    </Svg>
  );
}

export function IconArrowLeft({ title, ...p }) {
  return (
    <Svg title={title} {...p}>
      <path d="M19 12H5" />
      <path d="m11 6-6 6 6 6" />
    </Svg>
  );
}

export function IconArrowRight({ title, ...p }) {
  return (
    <Svg title={title} {...p}>
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </Svg>
  );
}

export function IconLogout({ title, ...p }) {
  return (
    <Svg title={title} {...p}>
      <path d="M15 5H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h9" />
      <path d="M18 12H9" />
      <path d="m15 9 3 3-3 3" />
    </Svg>
  );
}

export function IconSun({ title, ...p }) {
  return (
    <Svg title={title} {...p}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </Svg>
  );
}

export function IconMoon({ title, ...p }) {
  return (
    <Svg title={title} {...p}>
      <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />
    </Svg>
  );
}

export function IconShield({ title, ...p }) {
  return (
    <Svg title={title} {...p}>
      <path d="M12 3 5 6v5.5c0 4.4 3 8.2 7 9.5 4-1.3 7-5.1 7-9.5V6l-7-3Z" />
      <path d="m9.2 12 2 2 3.6-3.8" />
    </Svg>
  );
}

export function IconDownload({ title, ...p }) {
  return (
    <Svg title={title} {...p}>
      <path d="M12 4v11" />
      <path d="m7 10 5 5 5-5" />
      <path d="M4 20h16" />
    </Svg>
  );
}

export function IconLogo({ title, size = 28, ...p }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : "true"}
      focusable="false"
      {...p}
    >
      {title ? <title>{title}</title> : null}
      <rect width="32" height="32" rx="9" fill="var(--brand-500)" />
      <path
        d="M12 21.5V11.8l9-1.9v8.4"
        stroke="#fff"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="10.2" cy="21.6" r="2.5" fill="#fff" />
      <circle cx="19.2" cy="19" r="2.5" fill="#fff" />
    </svg>
  );
}

export const ICONS = {
  play: IconPlay,
  pause: IconPause,
  skipBack: IconSkipBack,
  skipForward: IconSkipForward,
  volume: IconVolume,
  volumeMute: IconVolumeMute,
  wave: IconWave,
  home: IconHome,
  library: IconLibrary,
  playlist: IconPlaylist,
  upload: IconUpload,
  users: IconUsers,
  creditCard: IconCreditCard,
  chart: IconChart,
  settings: IconSettings,
  shield: IconShield,
  search: IconSearch,
  bell: IconBell,
  check: IconCheck,
  checkCircle: IconCheckCircle,
  x: IconX,
  alert: IconAlert,
  info: IconInfo,
  plus: IconPlus,
  trash: IconTrash,
  more: IconMore,
  chevronDown: IconChevronDown,
  chevronRight: IconChevronRight,
  arrowLeft: IconArrowLeft,
  arrowRight: IconArrowRight,
  logout: IconLogout,
  sun: IconSun,
  moon: IconMoon,
  download: IconDownload,
};
