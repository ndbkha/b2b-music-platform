import "./globals.css";

export const metadata = {
  title: {
    default: "Soundroom — Music player",
    template: "%s · Soundroom",
  },
  description: "A focused music player for your personal catalogue.",
};

export const viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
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
