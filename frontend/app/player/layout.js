import { AuthProvider } from "@/lib/auth";
import { PlayerProvider } from "@/lib/player";

export default function PlayerLayout({ children }) {
  return (
    <AuthProvider>
      <PlayerProvider>{children}</PlayerProvider>
    </AuthProvider>
  );
}
