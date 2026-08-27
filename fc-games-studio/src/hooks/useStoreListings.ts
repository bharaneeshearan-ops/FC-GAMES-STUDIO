import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/authStore";
import type { StoreListing } from "@/lib/types";

export function useStoreListings() {
  const userId = useAuthStore((s) => s.session?.user.id);
  const [listings, setListings] = useState<StoreListing[]>([]); // approved, publicly browsable
  const [myListings, setMyListings] = useState<StoreListing[]>([]); // all of mine, any status
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from("store_listings")
      .select("*")
      .eq("status", "approved")
      .order("created_at", { ascending: false });
    setListings((data as StoreListing[]) ?? []);

    if (userId) {
      const { data: mine } = await supabase
        .from("store_listings")
        .select("*")
        .eq("publisher_id", userId)
        .order("created_at", { ascending: false });
      setMyListings((mine as StoreListing[]) ?? []);
    }
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    fetchAll();
    const channel = supabase
      .channel(`store-listings-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "store_listings" }, fetchAll)
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchAll]);

  /** New listings always start out 'pending' — the DB enforces this even if we tried to set it. */
  const createListing = async (input: Pick<StoreListing, "title" | "price_inr"> & Partial<StoreListing>) => {
    if (!userId) return "Not signed in";
    const { error } = await supabase.from("store_listings").insert({ ...input, publisher_id: userId });
    if (!error) await fetchAll();
    return error?.message ?? null;
  };

  /** Publishers can edit their own listing's content (title, price, art, etc.) any time —
   * the DB blocks anyone but an admin from touching `status` directly, so this can never
   * be used to self-approve or self-publish a listing. */
  const updateListing = async (id: string, patch: Partial<StoreListing>) => {
    const { error } = await supabase
      .from("store_listings")
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq("id", id);
    if (!error) await fetchAll();
    return error?.message ?? null;
  };

  const removeListing = async (id: string) => {
    const { error } = await supabase.from("store_listings").delete().eq("id", id);
    if (!error) await fetchAll();
    return error?.message ?? null;
  };

  return { listings, myListings, loading, createListing, updateListing, removeListing, refetch: fetchAll };
}