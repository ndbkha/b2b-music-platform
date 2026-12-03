/** @type {import('tailwindcss').Config} */
module.exports = {
  future: { hoverOnlyWhenSupported: true },
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}", "./lib/**/*.{js,ts,jsx,tsx,mdx}"],
  safelist: [
    // Ghép động trong components/ui.js — compiler không tự nhìn thấy
    "btn-primary", "btn-secondary", "btn-accent", "btn-ghost", "btn-danger",
    "btn-sm", "btn-md", "btn-lg", "btn-icon", "btn-pill",
    "card-panel", "card-album",
    "badge-neutral", "badge-success", "badge-warning", "badge-danger", "badge-info", "badge-brand",
  ],
  darkMode: ["class", '[data-theme="dark"]'],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)"],
        mono: ["var(--font-mono)"],
      },
      fontSize: {
        xs: ["var(--text-xs)"],
        sm: ["var(--text-sm)"],
        base: ["var(--text-base)"],
        lg: ["var(--text-lg)"],
        xl: ["var(--text-xl)"],
        "2xl": ["var(--text-2xl)"],
        "3xl": ["var(--text-3xl)"],
        "4xl": ["var(--text-4xl)"],
      },
      colors: {
        bg: "var(--bg)",
        "bg-elevated": "var(--bg-elevated)",
        surface: "var(--surface)",
        "surface-hover": "var(--surface-hover)",
        "surface-sunken": "var(--surface-sunken)",
        card: "var(--card)",
        "card-hover": "var(--card-hover)",
        border: "var(--border)",
        fg: "var(--fg)",
        "fg-muted": "var(--fg-muted)",
        "fg-subtle": "var(--fg-subtle)",
        brand: {
          100: "var(--brand-100)",
          400: "var(--brand-400)",
          500: "var(--brand-500)",
          600: "var(--brand-600)",
        },
        accent: { 500: "var(--accent-500)", 600: "var(--accent-600)" },
        success: "var(--success)",
        warning: "var(--warning)",
        danger: "var(--danger)",
        info: "var(--info)",
      },
      borderRadius: {
        sm: "var(--radius-sm)",
        md: "var(--radius-md)",
        lg: "var(--radius-lg)",
        xl: "var(--radius-xl)",
        panel: "var(--radius-panel)",
        pill: "var(--radius-pill)",
      },
      boxShadow: {
        sm: "var(--shadow-sm)",
        md: "var(--shadow-md)",
        lg: "var(--shadow-lg)",
      },
      spacing: {
        sidebar: "var(--sidebar-w)",
        topbar: "var(--topbar-h)",
        player: "var(--player-h)",
      },
      transitionTimingFunction: {
        out: "var(--ease-out)",
      },
      keyframes: {
        "fade-up": {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
        "scale-in": {
          from: { opacity: "0", transform: "scale(0.96)" },
          to: { opacity: "1", transform: "scale(1)" },
        },
        shimmer: {
          "100%": { transform: "translateX(100%)" },
        },
      },
      animation: {
        "fade-up": "fade-up var(--dur-slow) var(--ease-out) both",
        "fade-in": "fade-in var(--dur-base) var(--ease-out) both",
        "scale-in": "scale-in var(--dur-base) var(--ease-out) both",
      },
    },
  },
  plugins: [],
};
