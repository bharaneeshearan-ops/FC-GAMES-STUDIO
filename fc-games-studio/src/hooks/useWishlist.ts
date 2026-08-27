import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/authStore";
import type { StoreListing, WishlistItem } from "@/lib/types";

export function useWishlist() {
  const userId = useAuthStore((s) => s.session?.user.id);
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    const { data } = await supabase
      .from("wishlist_items")
      .select("*")
      .eq("owner_id", userId)
      .order("release_date", { ascending: true, nullsFirst: false });
    setItems((data as WishlistItem[]) ?? []);
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    fetchAll();
    if (!userId) return;
    const channel = supabase
      .channel(`wishlist-${userId}-${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "wishlist_items", filter: `owner_id=eq.${userId}` },
        fetchAll
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, fetchAll]);

  const addItem = async (input: Pick<WishlistItem, "name"> & Partial<WishlistItem>) => {
    if (!userId) return;
    const { error } = await supabase.from("wishlist_items").insert({ ...input, owner_id: userId });
    if (!error) await fetchAll();
    return error;
  };

  const updateItem = async (id: string, patch: Partial<WishlistItem>) => {
    const { error } = await supabase.from("wishlist_items").update(patch).eq("id", id);
    if (!error) await fetchAll();
    return error;
  };

  const removeItem = async (id: string) => {
    const { error } = await supabase.from("wishlist_items").delete().eq("id", id);
    if (!error) setItems((prev) => prev.filter((i) => i.id !== id));
    return error;
  };

  /** Moves a wishlist entry into the game library once you own it, then removes it from the wishlist. */
  const moveToLibrary = async (item: WishlistItem, exePath: string) => {
    if (!userId) return;
    const { error } = await supabase.from("games").insert({
      owner_id: userId,
      name: item.name,
      exe_path: exePath,
      cover_url: item.cover_url,
      genre: item.genre,
      notes: item.notes,
      release_date: item.release_date,
    });
    if (!error) await removeItem(item.id);
    return error;
  };

  // ---------- Steam-style: wishlist a real Store listing ----------
  const isWishlisted = (listingId: string) => items.some((i) => i.listing_id === listingId);
  const wishlistItemFor = (listingId: string) => items.find((i) => i.listing_id === listingId) ?? null;

  /** Adds a Store listing to the wishlist as a linked entry (snapshotting its art/genre/date). */
  const addListingToWishlist = async (listing: StoreListing) => {
    if (!userId) return "Not signed in";
    const { error } = await supabase.from("wishlist_items").insert({
      owner_id: userId,
      listing_id: listing.id,
      name: listing.title,
      cover_url: listing.cover_url,
      genre: listing.genre,
      release_date: listing.release_date,
      notify_on_release: true,
    });
    if (!error) await fetchAll();
    return error?.message ?? null;
  };

  const removeListingFromWishlist = async (listingId: string) => {
    if (!userId) return;
    const { error } = await supabase
      .from("wishlist_items")
      .delete()
      .eq("owner_id", userId)
      .eq("listing_id", listingId);
    if (!error) setItems((prev) => prev.filter((i) => i.listing_id !== listingId));
    return error;
  };

  /** One-click toggle for the heart button on Store cards / listing detail. */
  const toggleWishlistListing = async (listing: StoreListing) => {
    if (isWishlisted(listing.id)) return removeListingFromWishlist(listing.id);
    return addListingToWishlist(listing);
  };

  return {
    items,
    loading,
    addItem,
    updateItem,
    removeItem,
    moveToLibrary,
    isWishlisted,
    wishlistItemFor,
    toggleWishlistListing,
    refetch: fetchAll,
  };
}