import AppShell from "@/components/app-shell";

export default function AppLayout({ children }) {
  return <AppShell requiresPlayer>{children}</AppShell>;
}
