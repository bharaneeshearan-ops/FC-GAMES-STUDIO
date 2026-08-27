import { create } from "zustand";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import type { Profile } from "@/lib/types";

interface AuthState {
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  /** Set when a session is force-signed-out because the account is suspended. Shown on the Login page. */
  authNotice: string | null;
  clearAuthNotice: () => void;
  initialize: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (email: string, password: string, username: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  setManualStatus: (status: Profile["status"]) => Promise<void>;
}

/** Friendlier text for the postgres exception raised by the signup member-cap trigger. */
function humanizeAuthError(message: string): string {
  if (/member limit|registration is closed/i.test(message)) {
    return "This server has reached its member limit. Ask an admin to raise the cap or contact them for an invite.";
  }
  return message;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  session: null,
  profile: null,
  loading: true,
  authNotice: null,
  clearAuthNotice: () => set({ authNotice: null }),

  initialize: async () => {
    const { data } = await supabase.auth.getSession();
    set({ session: data.session, loading: false });
    if (data.session) await get().refreshProfile();

    supabase.auth.onAuthStateChange(async (_event, session) => {
      set({ session });
      if (session) {
        await get().refreshProfile();
        if (get().session) {
          await supabase.from("profiles").update({ status: "online" }).eq("id", session.user.id);
        }
      } else {
        set({ profile: null });
      }
    });
  },

  refreshProfile: async () => {
    const userId = get().session?.user.id;
    if (!userId) return;
    const { data } = await supabase.from("profiles").select("*").eq("id", userId).single();
    const profile = data as Profile | null;
    if (!profile) return;

    if (profile.is_suspended) {
      // Suspended accounts can still authenticate against Supabase Auth (RLS can't block that
      // step), so we enforce it here: immediately sign them back out and surface why.
      await supabase.auth.signOut();
      set({
        session: null,
        profile: null,
        authNotice: profile.suspension_reason
          ? `Your account has been suspended: ${profile.suspension_reason}`
          : "Your account has been suspended. Contact an admin for details.",
      });
      return;
    }

    set({ profile });
  },

  signIn: async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error?.message ?? null };
  },

  signUp: async (email, password, username) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { username } },
    });
    return { error: error ? humanizeAuthError(error.message) : null };
  },

  signOut: async () => {
    const userId = get().session?.user.id;
    if (userId) {
      await supabase.from("profiles").update({ status: "offline" }).eq("id", userId);
    }
    await supabase.auth.signOut();
    set({ session: null, profile: null });
  },

  setManualStatus: async (status) => {
    const userId = get().session?.user.id;
    if (!userId) return;
    await supabase.from("profiles").update({ status }).eq("id", userId);
    await get().refreshProfile();
  },
}));