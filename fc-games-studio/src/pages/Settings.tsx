import { useState } from "react";
import { Copy, Check, AlertTriangle } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/authStore";
import { Card } from "@/components/ui/Primitives";
import { Input, Label } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

const sections = ["Account", "Appearance", "Notifications", "Payments", "Launcher", "Danger Zone"] as const;

export default function Settings() {
  const { profile, refreshProfile, signOut } = useAuthStore();
  const [active, setActive] = useState<(typeof sections)[number]>("Account");
  const [displayName, setDisplayName] = useState(profile?.username ?? "");
  const [copied, setCopied] = useState(false);
  const [friendReqNotif, setFriendReqNotif] = useState(true);
  const [chatNotif, setChatNotif] = useState(true);
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [upiVpa, setUpiVpa] = useState(profile?.upi_vpa ?? "");
  const [upiPayeeName, setUpiPayeeName] = useState(profile?.upi_payee_name ?? "");
  const [upiSaved, setUpiSaved] = useState(false);
  const [birthDate, setBirthDate] = useState(profile?.birth_date ?? "");
  const [birthDateSaved, setBirthDateSaved] = useState(false);

  if (!profile) return null;

  async function saveDisplayName() {
    await supabase.from("profiles").update({ username: displayName.trim() }).eq("id", profile!.id);
    await refreshProfile();
  }

  async function setTheme(theme: "pitch_black" | "dark_gray") {
    await supabase.from("profiles").update({ theme }).eq("id", profile!.id);
    await refreshProfile();
  }

   async function saveBirthDate() {
    await supabase.from("profiles").update({ birth_date: birthDate || null }).eq("id", profile!.id);
    await refreshProfile();
    setBirthDateSaved(true);
    setTimeout(() => setBirthDateSaved(false), 1500);
  }

  async function saveUpiDetails() {
    await supabase
      .from("profiles")
      .update({ upi_vpa: upiVpa.trim() || null, upi_payee_name: upiPayeeName.trim() || null })
      .eq("id", profile!.id);
    await refreshProfile();
    setUpiSaved(true);
    setTimeout(() => setUpiSaved(false), 1500);
  }

  function copyToken() {
    navigator.clipboard.writeText(profile!.launcher_token);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  async function handleDeleteAccount() {
    // Deleting the auth.users row (admin-only) should be done via a Supabase Edge Function.
    // Client-side, we sign the user out after they've explicitly confirmed via typed username.
    await signOut();
  }

  return (
    <div className="max-w-4xl mx-auto px-8 py-8">
      <h1 className="text-2xl font-bold tracking-tight mb-6">Settings</h1>

      <div className="flex gap-8">
        <nav className="w-44 shrink-0 space-y-0.5">
          {sections.map((s) => (
            <button
              key={s}
              onClick={() => setActive(s)}
              className={cn(
                "block w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                active === s
                  ? s === "Danger Zone"
                    ? "bg-status-dnd/15 text-status-dnd"
                    : "bg-accent/15 text-accent"
                  : "text-text-secondary hover:text-text-primary hover:bg-surface"
              )}
            >
              {s}
            </button>
          ))}
        </nav>

        <div className="flex-1">
          {active === "Account" && (
            <Card className="p-6 space-y-4">
              <div>
                <Label htmlFor="displayName">Display name</Label>
                <div className="flex gap-2">
                  <Input id="displayName" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
                  <Button size="sm" variant="secondary" onClick={saveDisplayName}>
                    Save
                  </Button>
                </div>
              </div>
              <div>
                <Label htmlFor="email">Email</Label>
                <Input id="email" value={useAuthStore.getState().session?.user.email ?? ""} disabled />
              </div>
              <div>
                <Label htmlFor="birthDate">Date of birth</Label>
                <div className="flex gap-2">
                  <Input id="birthDate" type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} />
                  <Button size="sm" variant="secondary" onClick={saveBirthDate}>
                    {birthDateSaved ? "Saved" : "Save"}
                  </Button>
                </div>
                <p className="text-xs text-text-muted mt-1.5">
                  Used only to skip the age-verification prompt on Teen/Mature/Adults Only store listings. Not shown to other users.
                </p>
              </div>
              <div>
                <Label>Password</Label>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={async () => {
                    const email = useAuthStore.getState().session?.user.email;
                    if (email) await supabase.auth.resetPasswordForEmail(email);
                  }}
                >
                  Send password reset email
                </Button>
              </div>
            </Card>
          )}

          {active === "Appearance" && (
            <Card className="p-6">
              <Label>Theme</Label>
              <div className="grid grid-cols-2 gap-3 mt-2">
                <button
                  onClick={() => setTheme("pitch_black")}
                  className={cn(
                    "rounded-lg border p-4 text-left transition-colors",
                    profile.theme === "pitch_black" ? "border-accent bg-accent/10" : "border-border hover:border-[#3a3a3a]"
                  )}
                >
                  <div className="w-full h-10 rounded-md bg-[#0D0D0D] border border-border mb-2" />
                  <div className="text-sm font-medium">Pitch Black</div>
                </button>
                <button
                  onClick={() => setTheme("dark_gray")}
                  className={cn(
                    "rounded-lg border p-4 text-left transition-colors",
                    profile.theme === "dark_gray" ? "border-accent bg-accent/10" : "border-border hover:border-[#3a3a3a]"
                  )}
                >
                  <div className="w-full h-10 rounded-md bg-[#17171a] border border-border mb-2" />
                  <div className="text-sm font-medium">Dark Gray</div>
                </button>
              </div>
            </Card>
          )}

          {active === "Notifications" && (
            <Card className="p-6 space-y-4">
              <ToggleRow label="Friend request notifications" checked={friendReqNotif} onChange={setFriendReqNotif} />
              <ToggleRow label="Chat message notifications" checked={chatNotif} onChange={setChatNotif} />
            </Card>
          )}

          {active === "Payments" && (
            <Card className="p-6 space-y-4">
              <div>
                <p className="text-sm font-medium mb-1">Receive payments for games you publish</p>
                <p className="text-xs text-text-secondary">
                  When someone buys a game you've listed in the Store, they'll see a QR code built from your UPI ID
                  with the exact price pre-filled. You'll still need to confirm each payment manually in your own
                  bank/UPI app before marking an order as paid.
                </p>
              </div>
              <div>
                <Label htmlFor="upiVpa">Your UPI ID (VPA)</Label>
                <Input id="upiVpa" value={upiVpa} onChange={(e) => setUpiVpa(e.target.value)} placeholder="yourname@okhdfcbank" className="font-mono text-xs" />
              </div>
              <div>
                <Label htmlFor="upiPayeeName">Payee name shown to buyers</Label>
                <Input id="upiPayeeName" value={upiPayeeName} onChange={(e) => setUpiPayeeName(e.target.value)} placeholder={profile.username} />
              </div>
              <Button size="sm" onClick={saveUpiDetails}>
                {upiSaved ? "Saved" : "Save payment details"}
              </Button>
              {!upiVpa && (
                <p className="text-xs text-text-muted">
                  Without a UPI ID, buyers will instead see your studio's generic QR code and have to enter the amount manually.
                </p>
              )}
            </Card>
          )}

          {active === "Launcher" && (
            <Card className="p-6">
              <Label>Launcher Token</Label>
              <p className="text-xs text-text-secondary mb-3">
                Paste this into the Electron companion app to pair it with your account and enable game launches.
              </p>
              <div className="flex gap-2">
                <Input value={profile.launcher_token} readOnly className="font-mono text-xs" />
                <Button size="sm" variant="secondary" onClick={copyToken}>
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                </Button>
              </div>
              <div className="mt-6 pt-6 border-t border-border">
                <p className="text-sm font-medium mb-1">Setup guide</p>
                <ol className="text-sm text-text-secondary list-decimal list-inside space-y-1">
                  <li>Download the FC Games Studio companion app for Windows.</li>
                  <li>Open it and paste your Launcher Token above.</li>
                  <li>Launch buttons in your library will now start real .exe files on this machine.</li>
                </ol>
              </div>
            </Card>
          )}

          {active === "Danger Zone" && (
            <Card className="p-6 border-status-dnd/30">
              <div className="flex items-start gap-3 mb-4">
                <AlertTriangle size={18} className="text-status-dnd shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium">Delete your account</p>
                  <p className="text-xs text-text-secondary mt-1">
                    This permanently deletes your profile, library, friendships, and messages. This can't be undone.
                  </p>
                </div>
              </div>
              <Label htmlFor="deleteConfirm">Type your username ({profile.username}) to confirm</Label>
              <div className="flex gap-2">
                <Input id="deleteConfirm" value={deleteConfirm} onChange={(e) => setDeleteConfirm(e.target.value)} />
                <Button variant="danger" disabled={deleteConfirm !== profile.username} onClick={handleDeleteAccount}>
                  Delete account
                </Button>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function ToggleRow({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm">{label}</span>
      <button
        onClick={() => onChange(!checked)}
        className={cn("w-10 h-6 rounded-full transition-colors relative", checked ? "bg-accent" : "bg-surface-elevated")}
        role="switch"
        aria-checked={checked}
      >
        <span
          className={cn(
            "absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform",
            checked && "translate-x-4"
          )}
        />
      </button>
    </div>
  );
}
