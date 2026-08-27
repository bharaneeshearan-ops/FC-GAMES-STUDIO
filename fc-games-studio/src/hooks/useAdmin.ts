import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/authStore";
import type { Profile, StoreListing, StorePurchase } from "@/lib/types";

/** Admin-only dashboard data. RLS enforces the real access control server-side —
 * this hook simply won't return anything useful for a non-admin session. */
export function useAdmin() {
  const isAdmin = useAuthStore((s) => s.profile?.role === "admin");
  const [listings, setListings] = useState<StoreListing[]>([]);
  const [purchases, setPurchases] = useState<StorePurchase[]>([]);
  const [members, setMembers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const [{ data: listingRows }, { data: purchaseRows }, { data: memberRows }] = await Promise.all([
      supabase.from("store_listings").select("*").order("created_at", { ascending: false }),
      supabase.from("store_purchases").select("*").order("created_at", { ascending: false }),
      supabase.from("profiles").select("*").order("created_at", { ascending: false }),
    ]);
    setListings((listingRows as StoreListing[]) ?? []);
    setPurchases((purchaseRows as StorePurchase[]) ?? []);
    setMembers((memberRows as Profile[]) ?? []);
    setLoading(false);
  }, [isAdmin]);

  useEffect(() => {
    fetchAll();
    if (!isAdmin) return;
    const channel = supabase
      .channel(`admin-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "store_listings" }, fetchAll)
      .on("postgres_changes", { event: "*", schema: "public", table: "store_purchases" }, fetchAll)
      .on("postgres_changes", { event: "*", schema: "public", table: "profiles" }, fetchAll)
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [isAdmin, fetchAll]);

  // ---------- listings ----------
  const approveListing = async (id: string) => {
    const { error } = await supabase
      .from("store_listings")
      .update({ status: "approved", rejection_reason: null })
      .eq("id", id);
    if (!error) await fetchAll();
    return error?.message ?? null;
  };

  const rejectListing = async (id: string, reason: string) => {
    const { error } = await supabase.from("store_listings").update({ status: "rejected", rejection_reason: reason }).eq("id", id);
    if (!error) await fetchAll();
    return error?.message ?? null;
  };

  // ---------- purchases ----------
  const approvePurchase = async (id: string) => {
    const { error } = await supabase
      .from("store_purchases")
      .update({ status: "paid", verified_at: new Date().toISOString() })
      .eq("id", id);
    if (!error) await fetchAll();
    return error?.message ?? null;
  };

  const rejectPurchase = async (id: string) => {
    const { error } = await supabase
      .from("store_purchases")
      .update({ status: "rejected", verified_at: new Date().toISOString() })
      .eq("id", id);
    if (!error) await fetchAll();
    return error?.message ?? null;
  };

  // ---------- members ----------
  const suspendMember = async (id: string, reason: string) => {
    const { error } = await supabase.from("profiles").update({ is_suspended: true, suspension_reason: reason }).eq("id", id);
    if (!error) await fetchAll();
    return error?.message ?? null;
  };

  const unsuspendMember = async (id: string) => {
    const { error } = await supabase.from("profiles").update({ is_suspended: false, suspension_reason: null }).eq("id", id);
    if (!error) await fetchAll();
    return error?.message ?? null;
  };

  const setMemberRole = async (id: string, role: "user" | "admin") => {
    const { error } = await supabase.from("profiles").update({ role }).eq("id", id);
    if (!error) await fetchAll();
    return error?.message ?? null;
  };

  return {
    isAdmin,
    loading,
    listings,
    purchases,
    members,
    pendingListings: listings.filter((l) => l.status === "pending"),
    pendingPurchases: purchases.filter((p) => p.status === "pending"),
    approveListing,
    rejectListing,
    approvePurchase,
    rejectPurchase,
    suspendMember,
    unsuspendMember,
    setMemberRole,
    refetch: fetchAll,
  };
}