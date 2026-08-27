import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/authStore";
import type { StorePurchase } from "@/lib/types";

export function usePurchases() {
  const userId = useAuthStore((s) => s.session?.user.id);
  const [myPurchases, setMyPurchases] = useState<StorePurchase[]>([]); // things I bought
  const [mySales, setMySales] = useState<StorePurchase[]>([]); // things bought from me (read-only — admin verifies, not the publisher)
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    const { data: bought } = await supabase
      .from("store_purchases")
      .select("*")
      .eq("buyer_id", userId)
      .order("created_at", { ascending: false });
    setMyPurchases((bought as StorePurchase[]) ?? []);

    const { data: sales } = await supabase
      .from("store_purchases")
      .select("*")
      .eq("publisher_id", userId)
      .order("created_at", { ascending: false });
    setMySales((sales as StorePurchase[]) ?? []);
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    fetchAll();
    if (!userId) return;
    const channel = supabase
      .channel(`purchases-${userId}-${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "store_purchases", filter: `buyer_id=eq.${userId}` },
        fetchAll
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "store_purchases", filter: `publisher_id=eq.${userId}` },
        fetchAll
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, fetchAll]);

  /** Buyer submits their UPI transaction reference after paying the store's central UPI account.
   * Once an admin marks it 'paid', the game is auto-added to the buyer's library. */
  const submitPurchase = async (opts: {
    listingId: string;
    publisherId: string;
    amount: number;
    utrReference: string;
  }) => {
    if (!userId) return "Not signed in";
    const { error } = await supabase.from("store_purchases").insert({
      listing_id: opts.listingId,
      buyer_id: userId,
      publisher_id: opts.publisherId,
      amount_inr: opts.amount,
      utr_reference: opts.utrReference,
      status: "pending",
    });
    if (!error) await fetchAll();
    return error?.message ?? null;
  };

  /** Cart checkout — one UTR reference covers every item, grouped under a shared checkout_group_id
   * so an admin can review/approve the whole order together. */
  const submitCartCheckout = async (opts: {
    items: { listingId: string; publisherId: string; amount: number }[];
    utrReference: string;
  }) => {
    if (!userId) return "Not signed in";
    if (opts.items.length === 0) return "Cart is empty";
    const groupId = crypto.randomUUID();
    const rows = opts.items.map((i) => ({
      listing_id: i.listingId,
      buyer_id: userId,
      publisher_id: i.publisherId,
      amount_inr: i.amount,
      utr_reference: opts.utrReference,
      status: "pending" as const,
      checkout_group_id: groupId,
    }));
    const { error } = await supabase.from("store_purchases").insert(rows);
    if (!error) await fetchAll();
    return error?.message ?? null;
  };

  /** Free games (price = 0) skip payment entirely — the DB trigger verifies the price
   * server-side and marks the row 'paid' instantly, which auto-grants the game. */
  const claimFreeGame = async (opts: { listingId: string; publisherId: string }) => {
    if (!userId) return "Not signed in";
    const { error } = await supabase.from("store_purchases").insert({
      listing_id: opts.listingId,
      buyer_id: userId,
      publisher_id: opts.publisherId,
      amount_inr: 0,
      status: "pending", // overridden server-side to 'paid' if the listing is genuinely free
    });
    if (!error) await fetchAll();
    return error?.message ?? null;
  };

  return { myPurchases, mySales, loading, submitPurchase, submitCartCheckout, claimFreeGame, refetch: fetchAll };
}