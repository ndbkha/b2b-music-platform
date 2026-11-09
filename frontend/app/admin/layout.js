import AppShell from "@/components/app-shell";

export default function AdminLayout({ children }) {
  return (
    <AppShell variant="admin" requiresPlayer>
      {children}
    </AppShell>
  );
}
