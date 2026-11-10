import { Fragment, jsx, jsxs } from "react/jsx-runtime";
const paths = {
  album: /* @__PURE__ */ jsxs(Fragment, {
    children: [
      /* @__PURE__ */ jsx("rect", {
        x: "4",
        y: "4",
        width: "16",
        height: "16",
        rx: "2",
      }),
      /* @__PURE__ */ jsx("circle", { cx: "12", cy: "12", r: "3" }),
      /* @__PURE__ */ jsx("path", { d: "M8 4v4M16 4v4M8 16v4M16 16v4" }),
    ],
  }),
  analytics: /* @__PURE__ */ jsx(Fragment, {
    children: /* @__PURE__ */ jsx("path", {
      d: "M4 19V9M10 19V5M16 19v-7M22 19H2",
    }),
  }),
  back: /* @__PURE__ */ jsx(Fragment, {
    children: /* @__PURE__ */ jsx("path", { d: "m15 18-6-6 6-6" }),
  }),
  chevron: /* @__PURE__ */ jsx(Fragment, {
    children: /* @__PURE__ */ jsx("path", { d: "m9 18 6-6-6-6" }),
  }),
  clock: /* @__PURE__ */ jsxs(Fragment, {
    children: [
      /* @__PURE__ */ jsx("circle", { cx: "12", cy: "12", r: "9" }),
      /* @__PURE__ */ jsx("path", { d: "M12 7v5l3 2" }),
    ],
  }),
  dots: /* @__PURE__ */ jsxs(Fragment, {
    children: [
      /* @__PURE__ */ jsx("circle", { cx: "5", cy: "12", r: "1" }),
      /* @__PURE__ */ jsx("circle", { cx: "12", cy: "12", r: "1" }),
      /* @__PURE__ */ jsx("circle", { cx: "19", cy: "12", r: "1" }),
    ],
  }),
  heart: /* @__PURE__ */ jsx(Fragment, {
    children: /* @__PURE__ */ jsx("path", {
      d: "M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z",
    }),
  }),
  home: /* @__PURE__ */ jsxs(Fragment, {
    children: [
      /* @__PURE__ */ jsx("path", { d: "m3 11 9-8 9 8" }),
      /* @__PURE__ */ jsx("path", { d: "M5 10v10h14V10M9 20v-6h6v6" }),
    ],
  }),
  library: /* @__PURE__ */ jsx(Fragment, {
    children: /* @__PURE__ */ jsx("path", {
      d: "M4 19V5M9 19V5M14 19V5M19 19V5",
    }),
  }),
  lock: /* @__PURE__ */ jsxs(Fragment, {
    children: [
      /* @__PURE__ */ jsx("rect", {
        x: "5",
        y: "10",
        width: "14",
        height: "11",
        rx: "2",
      }),
      /* @__PURE__ */ jsx("path", { d: "M8 10V7a4 4 0 0 1 8 0v3" }),
    ],
  }),
  next: /* @__PURE__ */ jsxs(Fragment, {
    children: [
      /* @__PURE__ */ jsx("path", { d: "m5 5 10 7L5 19V5Z" }),
      /* @__PURE__ */ jsx("path", { d: "M19 5v14" }),
    ],
  }),
  pause: /* @__PURE__ */ jsx(Fragment, {
    children: /* @__PURE__ */ jsx("path", { d: "M9 5v14M15 5v14" }),
  }),
  play: /* @__PURE__ */ jsx(Fragment, {
    children: /* @__PURE__ */ jsx("path", { d: "m7 4 13 8-13 8V4Z" }),
  }),
  plus: /* @__PURE__ */ jsx(Fragment, {
    children: /* @__PURE__ */ jsx("path", { d: "M12 5v14M5 12h14" }),
  }),
  previous: /* @__PURE__ */ jsxs(Fragment, {
    children: [
      /* @__PURE__ */ jsx("path", { d: "M19 5 9 12l10 7V5Z" }),
      /* @__PURE__ */ jsx("path", { d: "M5 5v14" }),
    ],
  }),
  search: /* @__PURE__ */ jsxs(Fragment, {
    children: [
      /* @__PURE__ */ jsx("circle", { cx: "11", cy: "11", r: "7" }),
      /* @__PURE__ */ jsx("path", { d: "m20 20-4-4" }),
    ],
  }),
  settings: /* @__PURE__ */ jsxs(Fragment, {
    children: [
      /* @__PURE__ */ jsx("circle", { cx: "12", cy: "12", r: "3" }),
      /* @__PURE__ */ jsx("path", {
        d: "M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H3v-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.5V3h4v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.1v4H21a1.7 1.7 0 0 0-1.6 1Z",
      }),
    ],
  }),
  shield: /* @__PURE__ */ jsxs(Fragment, {
    children: [
      /* @__PURE__ */ jsx("path", {
        d: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z",
      }),
      /* @__PURE__ */ jsx("path", { d: "m9 12 2 2 4-5" }),
    ],
  }),
  shuffle: /* @__PURE__ */ jsx(Fragment, {
    children: /* @__PURE__ */ jsx("path", {
      d: "M3 7h3c5 0 7 10 12 10h3M18 14l3 3-3 3M3 17h3c2 0 3.5-1.5 5-4M18 4l3 3-3 3",
    }),
  }),
  speaker: /* @__PURE__ */ jsxs(Fragment, {
    children: [
      /* @__PURE__ */ jsx("path", { d: "M11 5 6 9H3v6h3l5 4V5Z" }),
      /* @__PURE__ */ jsx("path", {
        d: "M15 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12",
      }),
    ],
  }),
  verified: /* @__PURE__ */ jsxs(Fragment, {
    children: [
      /* @__PURE__ */ jsx("path", { d: "m9 12 2 2 4-4" }),
      /* @__PURE__ */ jsx("circle", { cx: "12", cy: "12", r: "9" }),
    ],
  }),
  volume: /* @__PURE__ */ jsxs(Fragment, {
    children: [
      /* @__PURE__ */ jsx("path", { d: "M11 5 6 9H3v6h3l5 4V5Z" }),
      /* @__PURE__ */ jsx("path", { d: "M15 9a4 4 0 0 1 0 6" }),
    ],
  }),
};
function Icon({ name, size = 18, fill = "none" }) {
  return /* @__PURE__ */ jsx("svg", {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill,
    stroke: "currentColor",
    strokeWidth: "1.7",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": "true",
    children: paths[name],
  });
}
export { Icon as default };
