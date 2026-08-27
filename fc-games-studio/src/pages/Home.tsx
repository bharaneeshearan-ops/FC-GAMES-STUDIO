import { useMemo } from "react";
import { Play, Gamepad2, Users, Clock } from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { useGames } from "@/hooks/useGames";
import { useFriends } from "@/hooks/useFriends";
import { Card, EmptyState, Avatar } from "@/components/ui/Primitives";
import { Button } from "@/components/ui/Button";
import { useNavigate } from "react-router-dom";
import { formatPlaytime } from "@/lib/format";

export default function Home() {
  const profile = useAuthStore((s) => s.profile);
  const { games, launchGame, playtimeByGame } = useGames();
  const { accepted } = useFriends();
  const navigate = useNavigate();

  const recentlyPlayed = useMemo(() => {
    const played = games.filter((g) => playtimeByGame[g.id]?.lastPlayedAt);
    return played
      .sort((a, b) => (playtimeByGame[b.id]!.lastPlayedAt! > playtimeByGame[a.id]!.lastPlayedAt! ? 1 : -1))
      .slice(0, 5);
  }, [games, playtimeByGame]);
  const onlineFriends = accepted.filter((f) => f.profile.status !== "offline" && f.profile.status !== "invisible");

  return (
    <div className="max-w-6xl mx-auto px-8 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight">Welcome back, {profile?.username ?? "gamer"}</h1>
        <p className="text-text-secondary text-sm mt-1">Here's what's happening in your library.</p>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-8">
        <StatCard icon={<Gamepad2 size={18} />} label="Total games" value={games.length} />
        <StatCard icon={<Clock size={18} />} label="Recently played" value={recentlyPlayed.length} />
        <StatCard icon={<Users size={18} />} label="Friends online" value={onlineFriends.length} />
      </div>

      <section className="mb-10">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold">Recently Played</h2>
          <button onClick={() => navigate("/library")} className="text-xs text-accent hover:text-accent-hover">
            View library
          </button>
        </div>
        {recentlyPlayed.length === 0 ? (
          <Card>
            <EmptyState
              icon={<Gamepad2 size={22} />}
              title="No games yet"
              description="Add your first game to start building your library."
              action={
                <Button size="sm" onClick={() => navigate("/library")}>
                  Add a game
                </Button>
              }
            />
          </Card>
        ) : (
          <div className="grid grid-cols-5 gap-4">
            {recentlyPlayed.map((g) => (
              <div key={g.id} className="rounded-card overflow-hidden bg-surface border border-border group relative">
                <div className="aspect-[3/4] bg-surface-elevated relative overflow-hidden">
                  {g.cover_url ? (
                    <img src={g.cover_url} className="w-full h-full object-cover" alt={g.name} />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-text-muted">
                      <Gamepad2 size={24} />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-2.5">
                    <div className="text-xs font-bold truncate mb-0.5">{g.name}</div>
                    <div className="text-[10px] text-text-secondary truncate mb-1.5">
                      {formatPlaytime(playtimeByGame[g.id]?.totalSeconds ?? 0)}
                    </div>
                    <Button size="sm" onClick={() => launchGame(g)} className="w-full opacity-0 group-hover:opacity-100 transition-opacity">
                      <Play size={12} />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="text-base font-semibold mb-4">Friends Activity</h2>
        {onlineFriends.length === 0 ? (
          <Card>
            <EmptyState
              icon={<Users size={22} />}
              title="No friends online"
              description="Add friends to see their activity here."
              action={
                <Button size="sm" onClick={() => navigate("/friends")}>
                  Find friends
                </Button>
              }
            />
          </Card>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {onlineFriends.map((f) => (
              <Card key={f.profile.id} className="flex items-center gap-3 p-3">
                <Avatar url={f.profile.avatar_url} name={f.profile.username} status={f.profile.status} />
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate">{f.profile.username}</div>
                  <div className="text-xs text-text-muted truncate capitalize">
                    {f.profile.status === "in_game" && f.profile.in_game_name
                      ? `In-Game: ${f.profile.in_game_name}`
                      : f.profile.status.replace("_", " ")}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <Card className="p-5 flex items-center gap-4">
      <div className="w-10 h-10 rounded-lg bg-accent/15 text-accent flex items-center justify-center">{icon}</div>
      <div>
        <div className="text-xl font-bold leading-tight">{value}</div>
        <div className="text-xs text-text-secondary">{label}</div>
      </div>
    </Card>
  );
}
