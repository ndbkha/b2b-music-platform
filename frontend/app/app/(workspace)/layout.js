import AppShell from "@/components/app-shell";
import { AuthProvider } from "@/lib/auth";
import { PlayerProvider } from "@/lib/player";
import PlayerBar from "@/components/player-bar";

export default function AppLayout({ children }) {
  return (
    <AuthProvider>
      <PlayerProvider>
        <AppShell requiresPlayer>
          {children}
          <PlayerBar />
        </AppShell>
      </PlayerProvider>
    </AuthProvider>
  );
}
