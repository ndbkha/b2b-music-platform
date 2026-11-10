import { AuthProvider } from "@/lib/auth";

export default function AuthRouteLayout({ children }) {
  return <AuthProvider>{children}</AuthProvider>;
}
