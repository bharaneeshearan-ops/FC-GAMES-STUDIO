import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/authStore";
import type { Friendship, Profile } from "@/lib/types";

export interface FriendEntry {
  friendship: Friendship;
  profile: Profile;
}

export function useFriends() {
  const userId = useAuthStore((s) => s.session?.user.id);
  const [accepted, setAccepted] = useState<FriendEntry[]>([]);
  const [incoming, setIncoming] = useState<FriendEntry[]>([]);
  const [outgoing, setOutgoing] = useState<FriendEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    if (!userId) return;
    setLoading(true);

    const { data: friendships } = await supabase
      .from("friendships")
      .select("*")
      .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`);

    const list = (friendships as Friendship[]) ?? [];
    const otherIds = list.map((f) => (f.requester_id === userId ? f.addressee_id : f.requester_id));

    let profilesById: Record<string, Profile> = {};
    if (otherIds.length) {
      const { data: profiles } = await supabase.from("profiles").select("*").in("id", otherIds);
      profilesById = Object.fromEntries(((profiles as Profile[]) ?? []).map((p) => [p.id, p]));
    }

    const acceptedList: FriendEntry[] = [];
    const incomingList: FriendEntry[] = [];
    const outgoingList: FriendEntry[] = [];

    for (const f of list) {
      const otherId = f.requester_id === userId ? f.addressee_id : f.requester_id;
      const profile = profilesById[otherId];
      if (!profile) continue;
      if (f.status === "accepted") acceptedList.push({ friendship: f, profile });
      else if (f.status === "pending" && f.addressee_id === userId) incomingList.push({ friendship: f, profile });
      else if (f.status === "pending" && f.requester_id === userId) outgoingList.push({ friendship: f, profile });
    }

    setAccepted(acceptedList);
    setIncoming(incomingList);
    setOutgoing(outgoingList);
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    fetchAll();
    if (!userId) return;

    const channel = supabase
      .channel(`friendships-and-presence-${userId}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "friendships" }, fetchAll)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "profiles" }, fetchAll)
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, fetchAll]);

  const sendRequest = async (usernameOrId: string) => {
    if (!userId) return "Not signed in";
    const { data: target } = await supabase
      .from("profiles")
      .select("id")
      .eq("username", usernameOrId)
      .maybeSingle();
    if (!target) return "No user found with that username";
    if (target.id === userId) return "You can't add yourself";

    const { error } = await supabase.from("friendships").insert({
      requester_id: userId,
      addressee_id: target.id,
      status: "pending",
    });
    if (!error) {
      await supabase.from("notifications").insert({
        user_id: target.id,
        type: "friend_request",
        payload: { from: userId },
      });
      await fetchAll();
    }
    return error?.message ?? null;
  };

  const respondToRequest = async (friendshipId: string, accept: boolean) => {
    if (accept) {
      await supabase.from("friendships").update({ status: "accepted" }).eq("id", friendshipId);
    } else {
      await supabase.from("friendships").delete().eq("id", friendshipId);
    }
    await fetchAll();
  };

  const cancelOrRemove = async (friendshipId: string) => {
    await supabase.from("friendships").delete().eq("id", friendshipId);
    await fetchAll();
  };

  return { accepted, incoming, outgoing, loading, sendRequest, respondToRequest, cancelOrRemove, refetch: fetchAll };
}
