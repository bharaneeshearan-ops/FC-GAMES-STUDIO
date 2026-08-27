import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/authStore";

export interface EarlyAccessGrant {
  id: string;
  listing_id: string;
  publisher_id: string;
  grantee_id: string;
  created_at: string;
  grantee_username: string;
}

interface MinimalListing {
  id: string;
  publisher_id: string;
  title: string;
}

export function useEarlyAccess(listingId?: string) {
    const userId = useAuthStore((s) => s.session?.user.id);
  const [grants, setGrants] = useState<EarlyAccessGrant[]>([]);
  const [myGrantedListingIds, setMyGrantedListingIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  const fetchForListing = useCallback(async () => {
    if (!listingId) return;
    const { data } = await supabase
      .from("early_access_grants")
      .select("*, grantee:profiles!early_access_grants_grantee_id_fkey(username)")
      .eq("listing_id", listingId)
      .order("created_at", { ascending: false });
    setGrants((data ?? []).map((g: any) => ({ ...g, grantee_username: g.grantee?.username ?? "unknown" })));
  }, [listingId]);

  const fetchMine = useCallback(async () => {
    if (!userId) return;
    const { data } = await supabase.from("early_access_grants").select("listing_id").eq("grantee_id", userId);
    setMyGrantedListingIds(new Set((data ?? []).map((g) => g.listing_id)));
  }, [userId]);

  useEffect(() => {
    setLoading(true);
    Promise.all([fetchForListing(), fetchMine()]).finally(() => setLoading(false));
  }, [fetchForListing, fetchMine]);

  async function grantAccess(listing: MinimalListing, username: string) {
    const cleaned = username.trim();
    if (!cleaned) return "Enter a username";

    const { data: target } = await supabase.from("profiles").select("id").eq("username", cleaned).maybeSingle();
    if (!target) return "No user found with that username";
    if (target.id === listing.publisher_id) return "That's you — you already own this listing";

    const { error: grantError } = await supabase.from("early_access_grants").insert({
      listing_id: listing.id,
      publisher_id: listing.publisher_id,
      grantee_id: target.id,
    });
    if (grantError) {
      return grantError.message.includes("duplicate") ? "This user already has early access" : grantError.message;
    }

    await supabase.from("store_purchases").insert({
      listing_id: listing.id,
      buyer_id: target.id,
      publisher_id: listing.publisher_id,
      amount_inr: 0,
      utr_reference: "EARLY_ACCESS",
      status: "paid",
    });

    await supabase.from("notifications").insert({
      user_id: target.id,
      type: "early_access_grant",
      payload: { listing_id: listing.id, listing_title: listing.title },
    });

    await fetchForListing();
    return null;
  }

  async function revokeAccess(grant: EarlyAccessGrant) {
    await supabase.from("early_access_grants").delete().eq("id", grant.id);
    await supabase
      .from("store_purchases")
      .delete()
      .eq("listing_id", grant.listing_id)
      .eq("buyer_id", grant.grantee_id)
      .eq("utr_reference", "EARLY_ACCESS");
    await fetchForListing();
  }

  return { grants, myGrantedListingIds, loading, grantAccess, revokeAccess };
}