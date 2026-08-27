import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/authStore";
import type { Game, LaunchEvent } from "@/lib/types";

export interface PlaytimeInfo {
  totalSeconds: number;
  lastPlayedAt: string | null;
  activeSessionStartedAt: string | null; // set while a session is in progress
}

export function useGames() {
  const userId = useAuthStore((s) => s.session?.user.id);
  const [games, setGames] = useState<Game[]>([]);
  const [events, setEvents] = useState<LaunchEvent[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchGames = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    const { data } = await supabase
      .from("games")
      .select("*")
      .eq("owner_id", userId)
      .order("created_at", { ascending: false });
    setGames((data as Game[]) ?? []);
    setLoading(false);
  }, [userId]);

  const fetchEvents = useCallback(async () => {
    if (!userId) return;
    const { data } = await supabase
      .from("launch_events")
      .select("*")
      .eq("owner_id", userId)
      .order("started_at", { ascending: false });
    setEvents((data as LaunchEvent[]) ?? []);
  }, [userId]);

  useEffect(() => {
    fetchGames();
    fetchEvents();
    if (!userId) return;

    const channel = supabase
      .channel(`launch-events-${userId}-${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "launch_events", filter: `owner_id=eq.${userId}` },
        fetchEvents
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, fetchGames, fetchEvents]);

  // gameId -> playtime derived from all sessions
  const playtimeByGame = useMemo(() => {
    const map: Record<string, PlaytimeInfo> = {};
    const byGame: Record<string, LaunchEvent[]> = {};
    for (const ev of events) {
      (byGame[ev.game_id] ??= []).push(ev);
    }

    for (const [gameId, gameEvents] of Object.entries(byGame)) {
      const sorted = [...gameEvents].sort(
        (a, b) => new Date(a.started_at).getTime() - new Date(b.started_at).getTime()
      );
      let totalSeconds = 0;
      let lastPlayedAt: string | null = null;
      let activeSessionStartedAt: string | null = null;

      for (const ev of sorted) {
        if (!lastPlayedAt || ev.started_at > lastPlayedAt) lastPlayedAt = ev.started_at;
        if (ev.status === "ended" && ev.ended_at) {
          const duration = (new Date(ev.ended_at).getTime() - new Date(ev.started_at).getTime()) / 1000;
          totalSeconds += Math.max(0, duration);
        } else if (ev.status === "started") {
          activeSessionStartedAt = ev.started_at;
        }
      }

      map[gameId] = { totalSeconds, lastPlayedAt, activeSessionStartedAt };
    }
    return map;
  }, [events]);

  const activeGameId = useMemo(
    () => Object.entries(playtimeByGame).find(([, info]) => info.activeSessionStartedAt)?.[0] ?? null,
    [playtimeByGame]
  );

  const addGame = async (input: Pick<Game, "name" | "exe_path"> & Partial<Game>) => {
    if (!userId) return;
    const { error } = await supabase.from("games").insert({ ...input, owner_id: userId });
    if (!error) await fetchGames();
    return error;
  };

  const updateGame = async (id: string, patch: Partial<Game>) => {
    const { error } = await supabase.from("games").update(patch).eq("id", id);
    if (!error) await fetchGames();
    return error;
  };

  const removeGame = async (id: string) => {
    const { error } = await supabase.from("games").delete().eq("id", id);
    if (!error) setGames((g) => g.filter((game) => game.id !== id));
    return error;
  };

  /** Starts a play session: writes a launch_events row with status='started'. */
  const launchGame = async (game: Game) => {
    await supabase.from("launch_events").insert({
      game_id: game.id,
      owner_id: game.owner_id,
      status: "started",
    });
    await fetchEvents();
  };

  /** Ends the currently-open session for a game by updating its row to status='ended'. */
  const endSession = async (game: Game) => {
    if (!userId) return;
    const { data } = await supabase
      .from("launch_events")
      .select("*")
      .eq("game_id", game.id)
      .eq("owner_id", userId)
      .eq("status", "started")
      .order("started_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!data) return;
    await supabase
      .from("launch_events")
      .update({ status: "ended", ended_at: new Date().toISOString() })
      .eq("id", data.id);
    await fetchEvents();
  };

  const isUpcoming = (game: Game) => !!game.release_date && new Date(game.release_date) > new Date();

  return {
    games,
    loading,
    addGame,
    updateGame,
    removeGame,
    launchGame,
    endSession,
    playtimeByGame,
    activeGameId,
    isUpcoming,
    refetch: fetchGames,
  };
}
