"use client";

import { useEffect, useState } from "react";

const KEY = "b2b_theme";

/** Đọc theme đã lưu, mặc định "dark". Áp dụng vào <html data-theme>. */
export function useTheme() {
  const [theme, setTheme] = useState("dark");

  useEffect(() => {
    let initial = "dark";
    try {
      initial = window.localStorage.getItem(KEY) || "dark";
    } catch {
      /* localStorage bị chặn */
    }
    setTheme(initial);
    document.documentElement.dataset.theme = initial;
  }, []);

  const toggle = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      window.localStorage.setItem(KEY, next);
    } catch {
      /* bỏ qua */
    }
  };

  return { theme, toggle };
}

/** Script chạy trước paint để tránh nháy trắng khi load trang light theme. */
export const themeInitScript = `(function(){try{var t=localStorage.getItem('${KEY}')||'dark';document.documentElement.dataset.theme=t;}catch(e){document.documentElement.dataset.theme='dark';}})();`;
