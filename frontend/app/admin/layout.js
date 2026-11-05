import AppShell from "@/components/app-shell";
import { PlayerProvider } from "@/lib/player";
import PlayerBar from "@/components/player-bar";

export default function AdminLayout({ children }) {
  return (
    <PlayerProvider>
      <AppShell variant="admin" requiresPlayer>
        {children}
        <PlayerBar />
      </AppShell>
    </PlayerProvider>
  );
}
