import AppShell from "@/components/app-shell";
import { PlayerProvider } from "@/lib/player";
import PlayerBar from "@/components/player-bar";

export default function AppLayout({ children }) {
  return (
    <PlayerProvider>
      <AppShell requiresPlayer>
        {children}
        <PlayerBar />
      </AppShell>
    </PlayerProvider>
  );
}
