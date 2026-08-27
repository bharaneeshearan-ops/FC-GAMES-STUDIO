import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { Search as SearchIcon } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useGames } from "@/hooks/useGames";
import { GameCard } from "@/components/games/GameCard";
import { Avatar, EmptyState } from "@/components/ui/Primitives";
import { cn } from "@/lib/cn";
import type { Profile } from "@/lib/types";

export default function SearchPage() {
  const [params] = useSearchParams();
  const q = params.get("q") ?? "";
  const [tab, setTab] = useState<"games" | "users">("games");
  const { games, launchGame, endSession, removeGame, updateGame, playtimeByGame, activeGameId, isUpcoming } = useGames();
  const [users, setUsers] = useState<Profile[]>([]);

  async function releaseGame(game: (typeof games)[number]) {
    await updateGame(game.id, { release_date: null });
  }

  const matchedGames = games.filter((g) => g.name.toLowerCase().includes(q.toLowerCase()));

  useEffect(() => {
    if (!q.trim()) {
      setUsers([]);
      return;
    }
    supabase
      .from("profiles")
      .select("*")
      .ilike("username", `%${q}%`)
      .limit(20)
      .then(({ data }) => setUsers((data as Profile[]) ?? []));
  }, [q]);

  return (
    <div className="max-w-4xl mx-auto px-8 py-8">
      <h1 className="text-xl font-bold tracking-tight mb-1">Search results for "{q}"</h1>

      <div className="flex items-center gap-1 border-b border-border mb-6 mt-4">
        {(["games", "users"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              "px-4 py-2.5 text-sm font-medium border-b-2 -mb-px capitalize transition-colors",
              tab === t ? "border-accent text-text-primary" : "border-transparent text-text-secondary hover:text-text-primary"
            )}
          >
            {t} {t === "games" ? `(${matchedGames.length})` : `(${users.length})`}
          </button>
        ))}
      </div>

      {tab === "games" &&
        (matchedGames.length === 0 ? (
          <EmptyState icon={<SearchIcon size={22} />} title="No games found" description="Try a different search term." />
        ) : (
          <div className="grid grid-cols-5 gap-4">
            {matchedGames.map((g) => (
              <GameCard
                key={g.id}
                game={g}
                view="grid"
                playtime={playtimeByGame[g.id]}
                isActive={activeGameId === g.id}
                isUpcoming={isUpcoming(g)}
                onLaunch={launchGame}
                onStop={endSession}
                onEdit={() => {}}
                onRemove={removeGame}
                onRelease={releaseGame}
              />
            ))}
          </div>
        ))}

      {tab === "users" &&
        (users.length === 0 ? (
          <EmptyState icon={<SearchIcon size={22} />} title="No users found" description="Try a different username." />
        ) : (
          <div className="space-y-1">
            {users.map((u) => (
              <Link key={u.id} to={`/profile/${u.id}`} className="flex items-center gap-3 p-3 rounded-lg hover:bg-surface transition-colors">
                <Avatar url={u.avatar_url} name={u.username} status={u.status} />
                <span className="text-sm font-medium">{u.username}</span>
              </Link>
            ))}
          </div>
        ))}
    </div>
  );
}
