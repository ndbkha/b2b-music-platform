import PlayerScreen from "@/components/web-player/player-screen";
import { AuthProvider } from "@/lib/auth";
import { PlayerProvider } from "@/lib/player";
import AppShell from "@/components/app-shell";
import PlayerBar from "@/components/player-bar";

export const metadata = { title: "Player" };

export default function PlayerPage() {
  return (
    <AuthProvider>
      <PlayerProvider>
        <AppShell requiresPlayer>
          <PlayerScreen />
          <PlayerBar />
        </AppShell>
      </PlayerProvider>
    </AuthProvider>
  );
}
