import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { SiteSettings } from "@/lib/types";

export function useSiteSettings() {
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchSettings = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from("site_settings").select("*").eq("id", true).single();
    setSettings((data as SiteSettings) ?? null);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchSettings();
    const channel = supabase
      .channel(`site-settings-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "site_settings" }, fetchSettings)
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchSettings]);

  /** Admin-only — RLS rejects this for non-admins. */
  const updateSettings = async (patch: Partial<Pick<SiteSettings, "max_users" | "store_upi_vpa" | "store_upi_payee_name">>) => {
    const { error } = await supabase
      .from("site_settings")
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq("id", true);
    if (!error) await fetchSettings();
    return error?.message ?? null;
  };

  return { settings, loading, updateSettings, refetch: fetchSettings };
}