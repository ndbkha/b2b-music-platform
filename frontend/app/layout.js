import "./globals.css";

export const metadata = {
  title: "B2B Music Platform",
  description: "Music management for business",
};

export default function RootLayout({ children }) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}

