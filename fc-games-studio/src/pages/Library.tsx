import { useMemo, useState } from "react";
import { Plus, LayoutGrid, List, Search, Gamepad2, Heart, Play, Square, Clock, Flame, ShoppingBag } from "lucide-react";
import { Link } from "react-router-dom";
import { useGames } from "@/hooks/useGames";
import { isDesktopApp } from "@/hooks/useDesktopLauncher";
import { GameCard } from "@/components/games/GameCard";
import { AddGameModal } from "@/components/games/AddGameModal";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/Primitives";
import { cn } from "@/lib/cn";
import { formatPlaytime } from "@/lib/format";
import type { Game } from "@/lib/types";

type SortOption = "recent" | "alphabetical" | "most_played" | "recently_added";

const sortOptions: { value: SortOption; label: string }[] = [
  { value: "recent", label: "Recently Played" },
  { value: "recently_added", label: "Recently Added" },
  { value: "most_played", label: "Most Played" },
  { value: "alphabetical", label: "A → Z" },
];

export default function Library() {
  const { games, loading, addGame, updateGame, removeGame, launchGame, endSession, playtimeByGame, activeGameId, isUpcoming } =
    useGames();
  const [view, setView] = useState<"grid" | "list">("grid");
  const [query, setQuery] = useState("");
  const [genreFilter, setGenreFilter] = useState("all");
  const [sort, setSort] = useState<SortOption>("recent");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGame, setEditingGame] = useState<Game | null>(null);

  const genres = useMemo(() => Array.from(new Set(games.map((g) => g.genre).filter(Boolean))) as string[], [games]);

  async function handleUninstall(game: Game) {
    if (isDesktopApp) await window.launcherAPI!.uninstallGame(game.name);
    await removeGame(game.id);
  }

  // ---------- Steam-style stats ----------
  const totalPlaySeconds = useMemo(
    () => Object.values(playtimeByGame).reduce((sum, p) => sum + p.totalSeconds, 0),
    [playtimeByGame]
  );
  const storeOwnedCount = useMemo(
    () => games.filter((g) => g.notes === "Purchased from the Store").length,
    [games]
  );

  const heroGame = useMemo(() => {
    if (activeGameId) return games.find((g) => g.id === activeGameId) ?? null;
    const played = games
      .filter((g) => playtimeByGame[g.id]?.lastPlayedAt && !isUpcoming(g))
      .sort(
        (a, b) =>
          new Date(playtimeByGame[b.id].lastPlayedAt!).getTime() - new Date(playtimeByGame[a.id].lastPlayedAt!).getTime()
      );
    return played[0] ?? null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [games, activeGameId, playtimeByGame]);

  const filtered = games
    .filter((g) => {
      const matchesQuery = g.name.toLowerCase().includes(query.toLowerCase());
      const matchesGenre = genreFilter === "all" || g.genre === genreFilter;
      return matchesQuery && matchesGenre;
    })
    .sort((a, b) => {
      if (sort === "alphabetical") return a.name.localeCompare(b.name);
      if (sort === "most_played") return (playtimeByGame[b.id]?.totalSeconds ?? 0) - (playtimeByGame[a.id]?.totalSeconds ?? 0);
      if (sort === "recently_added") return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      // recent
      const aLast = playtimeByGame[a.id]?.lastPlayedAt;
      const bLast = playtimeByGame[b.id]?.lastPlayedAt;
      if (!aLast && !bLast) return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      if (!aLast) return 1;
      if (!bLast) return -1;
      return new Date(bLast).getTime() - new Date(aLast).getTime();
    });

  async function handleSave(data: Pick<Game, "name" | "exe_path"> & Partial<Game>) {
    if (editingGame) {
      const { id, ...patch } = data as Game;
      await updateGame(editingGame.id, patch);
      setEditingGame(null);
    } else {
      await addGame(data);
    }
  }

  async function releaseGame(game: Game) {
    await updateGame(game.id, { release_date: null });
  }

  const heroPlaytime = heroGame ? playtimeByGame[heroGame.id] : undefined;
  const heroIsActive = !!heroGame && activeGameId === heroGame.id;

  return (
    <div className="max-w-6xl mx-auto px-8 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Library</h1>
          <p className="text-text-secondary text-sm mt-1">{games.length} games installed</p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/wishlist">
            <Button variant="secondary">
              <Heart size={16} /> Wishlist
            </Button>
          </Link>
          <Button onClick={() => { setEditingGame(null); setModalOpen(true); }}>
            <Plus size={16} /> Add Game
          </Button>
        </div>
      </div>

      {/* ---------- Stats bar ---------- */}
      {games.length > 0 && (
        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="bg-surface border border-border rounded-lg px-4 py-3 flex items-center gap-3">
            <div className="w-9 h-9 rounded-md bg-accent/10 text-accent flex items-center justify-center shrink-0">
              <Gamepad2 size={16} />
            </div>
            <div>
              <div className="text-lg font-bold leading-tight">{games.length}</div>
              <div className="text-xs text-text-muted">Games in library</div>
            </div>
          </div>
          <div className="bg-surface border border-border rounded-lg px-4 py-3 flex items-center gap-3">
            <div className="w-9 h-9 rounded-md bg-accent-gold/10 text-accent-gold flex items-center justify-center shrink-0">
              <Clock size={16} />
            </div>
            <div>
              <div className="text-lg font-bold leading-tight">{formatPlaytime(totalPlaySeconds).replace(" played", "")}</div>
              <div className="text-xs text-text-muted">Total playtime</div>
            </div>
          </div>
          <div className="bg-surface border border-border rounded-lg px-4 py-3 flex items-center gap-3">
            <div className="w-9 h-9 rounded-md bg-status-online/10 text-status-online flex items-center justify-center shrink-0">
              <ShoppingBag size={16} />
            </div>
            <div>
              <div className="text-lg font-bold leading-tight">{storeOwnedCount}</div>
              <div className="text-xs text-text-muted">Bought from Store</div>
            </div>
          </div>
        </div>
      )}

      {/* ---------- Continue Playing hero ---------- */}
      {heroGame && (
        <div className="relative rounded-card overflow-hidden mb-6 h-44 group">
          {heroGame.cover_url ? (
            <img src={heroGame.cover_url} alt={heroGame.name} className="absolute inset-0 w-full h-full object-cover" />
          ) : (
            <div className="absolute inset-0 bg-surface-elevated" />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/60 to-black/20" />
          <div className="relative h-full flex flex-col justify-end p-5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-accent-gold mb-1">
              <Flame size={12} /> {heroIsActive ? "Playing Now" : "Continue Playing"}
            </div>
            <div className="text-xl font-bold text-white mb-1">{heroGame.name}</div>
            <div className="text-xs text-white/70 mb-3">
              {heroPlaytime?.totalSeconds ? formatPlaytime(heroPlaytime.totalSeconds) : "Not played yet"}
            </div>
            {heroIsActive ? (
              <Button size="sm" variant="danger" className="w-fit" onClick={() => endSession(heroGame)}>
                <Square size={13} /> Stop
              </Button>
            ) : (
              <Button size="sm" className="w-fit" onClick={() => launchGame(heroGame)}>
                <Play size={13} /> Launch
              </Button>
            )}
          </div>
        </div>
      )}

      <div className="flex items-center gap-3 mb-6">
        <div className="relative flex-1 max-w-xs">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search your library..."
            className="w-full bg-surface border border-border rounded-lg pl-9 pr-3 py-2 text-sm placeholder:text-text-muted focus:outline-none focus:border-accent"
          />
        </div>

        <select
          value={genreFilter}
          onChange={(e) => setGenreFilter(e.target.value)}
          className="bg-surface border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-accent"
        >
          <option value="all">All genres</option>
          {genres.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as SortOption)}
          className="bg-surface border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-accent"
        >
          {sortOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              Sort: {opt.label}
            </option>
          ))}
        </select>

        <div className="flex-1" />

        <div className="flex items-center bg-surface border border-border rounded-lg p-0.5">
          <button
            onClick={() => setView("grid")}
            className={cn("p-1.5 rounded-md", view === "grid" ? "bg-surface-elevated text-text-primary" : "text-text-muted")}
            aria-label="Grid view"
          >
            <LayoutGrid size={15} />
          </button>
          <button
            onClick={() => setView("list")}
            className={cn("p-1.5 rounded-md", view === "list" ? "bg-surface-elevated text-text-primary" : "text-text-muted")}
            aria-label="List view"
          >
            <List size={15} />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="text-sm text-text-muted">Loading library...</div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Gamepad2 size={22} />}
          title={games.length === 0 ? "Your library is empty" : "No games match your search"}
          description={
            games.length === 0
              ? "Add your first game to start organizing your local install."
              : "Try a different search term or filter."
          }
          action={
            games.length === 0 && (
              <Button size="sm" onClick={() => setModalOpen(true)}>
                <Plus size={14} /> Add Game
              </Button>
            )
          }
        />
      ) : view === "grid" ? (
        <div className="grid grid-cols-5 gap-4">
          {filtered.map((g) => (
            <GameCard
              key={g.id}
              game={g}
              view="grid"
              playtime={playtimeByGame[g.id]}
              isActive={activeGameId === g.id}
              isUpcoming={isUpcoming(g)}
              onLaunch={launchGame}
              onStop={endSession}
              onEdit={(game) => { setEditingGame(game); setModalOpen(true); }}
              onRemove={removeGame}
              onUninstall={handleUninstall}
              onRelease={releaseGame}
            />
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((g) => (
            <GameCard
              key={g.id}
              game={g}
              view="list"
              playtime={playtimeByGame[g.id]}
              isActive={activeGameId === g.id}
              isUpcoming={isUpcoming(g)}
              onLaunch={launchGame}
              onStop={endSession}
              onEdit={(game) => { setEditingGame(game); setModalOpen(true); }}
              onRemove={removeGame}
              onUninstall={handleUninstall}
              onRelease={releaseGame}
            />
          ))}
        </div>
      )}

      <AddGameModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditingGame(null); }}
        onSave={handleSave}
        editingGame={editingGame}
      />
    </div>
  );
}