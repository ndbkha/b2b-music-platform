import Link from "next/link";

/* ── Button ──────────────────────────────────────────────────── */
export function Button({
  as: Tag = "button",
  variant = "primary",
  size = "md",
  pill = false,
  className = "",
  ...rest
}) {
  const isLink = Tag === Link;
  const classes = `btn btn-${variant} btn-${size} ${pill ? "btn-pill" : ""} ${className}`;
  if (isLink) return <Link className={classes} {...rest} />;
  return <Tag className={classes} {...rest} />;
}

/* ── Card ────────────────────────────────────────────────────── */
export function Card({ className = "", as: Tag = "div", panel = false, ...rest }) {
  return <Tag className={`${panel ? "card-panel" : "card"} ${className}`} {...rest} />;
}

export function CardHeader({ title, subtitle, action, className = "" }) {
  return (
    <div
      className={`flex items-start justify-between gap-4 border-b border-[var(--border)] px-5 py-4 ${className}`}
    >
      <div className="min-w-0">
        <h3 className="truncate text-base font-medium">{title}</h3>
        {subtitle ? (
          <p className="mt-0.5 text-sm text-[var(--fg-muted)]">{subtitle}</p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

/* ── Badge ───────────────────────────────────────────────────── */
export function Badge({ tone = "neutral", children, className = "" }) {
  return <span className={`badge badge-${tone} ${className}`}>{children}</span>;
}

const TRACK_STATUS = {
  draft: { label: "Nháp", tone: "neutral" },
  pending: { label: "Chờ duyệt", tone: "warning" },
  published: { label: "Đã duyệt", tone: "success" },
  rejected: { label: "Từ chối", tone: "danger" },
};

export function TrackStatusBadge({ status }) {
  const cfg = TRACK_STATUS[status] ?? TRACK_STATUS.draft;
  return <Badge tone={cfg.tone}>{cfg.label}</Badge>;
}

/* ── Field wrappers ─────────────────────────────────────────── */
export function Field({ label, htmlFor, hint, error, children, className = "" }) {
  return (
    <div className={`field ${className}`}>
      {label ? (
        <label className="field-label" htmlFor={htmlFor}>
          {label}
        </label>
      ) : null}
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} className="field-error" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="field-hint">{hint}</p>
      ) : null}
    </div>
  );
}

/* ── Empty state ────────────────────────────────────────────── */
export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
      {Icon ? (
        <div className="flex h-12 w-12 items-center justify-center rounded-[var(--radius-lg)] bg-[var(--surface-hover)] text-[var(--fg-subtle)]">
          <Icon size={24} />
        </div>
      ) : null}
      <div>
        <p className="text-base font-medium">{title}</p>
        {description ? (
          <p className="mx-auto mt-1 max-w-sm text-sm text-[var(--fg-muted)]">
            {description}
          </p>
        ) : null}
      </div>
      {action}
    </div>
  );
}

/* ── Skeleton ────────────────────────────────────────────────── */
export function Skeleton({ className = "" }) {
  return <div className={`skeleton ${className}`} />;
}

/* ── Section heading ────────────────────────────────────────── */
export function PageHeader({ title, subtitle, action, breadcrumb, as: Heading = "h1" }) {
  return (
    <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {breadcrumb ? <div className="mb-1.5">{breadcrumb}</div> : null}
        <Heading className="text-2xl font-medium tracking-normal">{title}</Heading>
        {subtitle ? (
          <p className="mt-1 max-w-2xl text-sm text-[var(--fg-muted)]">{subtitle}</p>
        ) : null}
      </div>
      {action ? <div className="flex shrink-0 gap-2">{action}</div> : null}
    </header>
  );
}

/* ── Tabs ───────────────────────────────────────────────────── */
export function Tabs({ items, active, onChange, ariaLabel = "Tabs" }) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="no-scrollbar flex gap-1 overflow-x-auto border-b border-[var(--border)]"
    >
      {items.map((item) => {
        const selected = item.value === active;
        return (
          <button
            key={item.value}
            role="tab"
            type="button"
            aria-selected={selected}
            onClick={() => onChange(item.value)}
            className={`relative shrink-0 px-3.5 py-2.5 text-sm font-semibold transition-colors duration-[var(--dur-fast)] ${
              selected
                ? "text-[var(--fg)]"
                : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
            }`}
          >
            {item.label}
            {selected ? (
              <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-[var(--brand-500)]" />
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

/* ── Progress / usage bar ───────────────────────────────────── */
export function UsageBar({ value, max = 100, tone = "brand", label }) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  const bg =
    tone === "danger"
      ? "var(--danger)"
      : tone === "warning"
        ? "var(--warning)"
        : "var(--brand-500)";
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-hover)]"
    >
      <div
        className="h-full rounded-full transition-[width] duration-[var(--dur-slow)] ease-out"
        style={{ width: `${pct}%`, background: bg }}
      />
    </div>
  );
}

/* ── Avatar ─────────────────────────────────────────────────── */
export function Avatar({ name, size = 36, src }) {
  const initials = (name || "?")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={name || "Ảnh đại diện"}
        width={size}
        height={size}
        className="shrink-0 rounded-full object-cover"
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size, fontSize: size * 0.36 }}
      className="flex shrink-0 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--brand-500)_22%,transparent)] font-medium text-[var(--brand-400)]"
    >
      {initials}
    </span>
  );
}
