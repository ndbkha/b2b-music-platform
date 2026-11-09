import "./globals.css";
import { Plus_Jakarta_Sans, Fira_Code } from "next/font/google";
import { AuthProvider } from "@/lib/auth";
import { PlayerProvider } from "@/lib/player";
import PlayerBar from "@/components/player-bar";
import { themeInitScript } from "@/lib/theme";

const sans = Plus_Jakarta_Sans({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "600", "700", "800"],
  variable: "--font-sans-loaded",
  display: "swap",
});

const mono = Fira_Code({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono-loaded",
  display: "swap",
});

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
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className={`${sans.variable} ${mono.variable}`}>
        <AuthProvider>
          <PlayerProvider>
            {children}
            <PlayerBar />
          </PlayerProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
