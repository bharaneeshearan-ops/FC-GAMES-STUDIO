import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/authStore";
import type { CartItem, StoreListing } from "@/lib/types";

export function useCart() {
  const userId = useAuthStore((s) => s.session?.user.id);
  const [items, setItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    // Nested select pulls the live listing (price, cover, status) alongside each cart row.
    const { data } = await supabase
      .from("cart_items")
      .select("*, listing:store_listings(*)")
      .eq("owner_id", userId)
      .order("created_at", { ascending: false });
    setItems((data as CartItem[]) ?? []);
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    fetchAll();
    if (!userId) return;
    const channel = supabase
      .channel(`cart-${userId}-${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "cart_items", filter: `owner_id=eq.${userId}` },
        fetchAll
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, fetchAll]);

  const isInCart = (listingId: string) => items.some((i) => i.listing_id === listingId);

  const addToCart = async (listing: StoreListing) => {
    if (!userId) return "Not signed in";
    const { error } = await supabase.from("cart_items").insert({ owner_id: userId, listing_id: listing.id });
    if (!error) await fetchAll();
    return error?.message ?? null;
  };

  const removeFromCart = async (listingId: string) => {
    if (!userId) return;
    const { error } = await supabase.from("cart_items").delete().eq("owner_id", userId).eq("listing_id", listingId);
    if (!error) setItems((prev) => prev.filter((i) => i.listing_id !== listingId));
    return error;
  };

  /** One-click toggle for cart buttons on Store cards / listing detail. */
  const toggleCart = async (listing: StoreListing) => {
    if (isInCart(listing.id)) return removeFromCart(listing.id);
    return addToCart(listing);
  };

  /** Called after a successful checkout to clear just the items that were paid for. */
  const clearItems = async (listingIds: string[]) => {
    if (!userId || listingIds.length === 0) return;
    await supabase.from("cart_items").delete().eq("owner_id", userId).in("listing_id", listingIds);
    setItems((prev) => prev.filter((i) => !listingIds.includes(i.listing_id)));
  };

  const total = items.reduce((sum, i) => sum + (i.listing?.price_inr ?? 0), 0);

  return { items, loading, isInCart, addToCart, removeFromCart, toggleCart, clearItems, total, refetch: fetchAll };
}