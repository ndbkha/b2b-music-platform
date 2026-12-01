import "./globals.css";

export const metadata = {
  title: {
    default: "B2B Music — Nhạc cho doanh nghiệp",
    template: "%s · B2B Music",
  },
  description: "Chọn gói nhạc, quản lý giấy phép và phát nhạc tại cơ sở kinh doanh.",
};

export const viewport = {
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#161513" },
    { media: "(prefers-color-scheme: light)", color: "#f7f4ee" },
  ],
};

export default function RootLayout({ children }) {
  return (
    <html lang="vi" data-theme="dark" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
