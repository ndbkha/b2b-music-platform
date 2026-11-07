import "./globals.css";

export const metadata = {
  title: {
    default: "B2B Music Platform — Nền tảng quản lý nhạc cho doanh nghiệp",
    template: "%s · B2B Music Platform",
  },
  description:
    "Nền tảng quản lý thư viện nhạc cho doanh nghiệp: duyệt nội dung, playlist nội bộ, báo cáo sử dụng và quản lý gói dịch vụ.",
};

export const viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0b0d14" },
    { media: "(prefers-color-scheme: light)", color: "#f7f8fa" },
  ],
};

export default function RootLayout({ children }) {
  return (
    <html lang="vi" data-theme="dark" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
