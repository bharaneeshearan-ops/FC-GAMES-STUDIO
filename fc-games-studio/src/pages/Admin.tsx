import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ShieldCheck,
  Check,
  X as XIcon,
  Clock,
  CheckCircle2,
  XCircle,
  Store as StoreIcon,
  IndianRupee,
  Settings as SettingsIcon,
  Ban,
  ShieldOff,
  Crown,
} from "lucide-react";
import { format } from "date-fns";
import { useAdmin } from "@/hooks/useAdmin";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import { Card, EmptyState, Avatar } from "@/components/ui/Primitives";
import { Button } from "@/components/ui/Button";
import { Input, Label, Textarea } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Primitives";
import { cn } from "@/lib/cn";
import type { Profile, StoreListing } from "@/lib/types";

const tabs = ["Listings", "Purchases", "Members", "Settings"] as const;
type Tab = (typeof tabs)[number];

export default function Admin() {
  const [tab, setTab] = useState<Tab>("Listings");
  const admin = useAdmin();

  if (!admin.isAdmin) {
    return (
      <div className="max-w-md mx-auto px-8 py-16 text-center">
        <ShieldOff size={28} className="mx-auto text-text-muted mb-3" />
        <p className="text-sm text-text-secondary">You don't have access to this page.</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-8 py-8">
      <div className="flex items-center gap-2 mb-1">
        <ShieldCheck size={20} className="text-accent" />
        <h1 className="text-2xl font-bold tracking-tight">Admin</h1>
      </div>
      <p className="text-text-secondary text-sm mb-6">Approve listings and payments, manage members, and configure the store.</p>

      <div className="flex items-center gap-1 border-b border-border mb-6">
        {tabs.map((t) => {
          const count =
            t === "Listings" ? admin.pendingListings.length : t === "Purchases" ? admin.pendingPurchases.length : 0;
          return (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={cn(
                "px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors",
                tab === t ? "border-accent text-text-primary" : "border-transparent text-text-secondary hover:text-text-primary"
              )}
            >
              {t}
              {count > 0 && (
                <span className="ml-1.5 text-[10px] font-bold bg-accent text-white rounded-full px-1.5 py-0.5">{count}</span>
              )}
            </button>
          );
        })}
      </div>

      {tab === "Listings" && <ListingsTab admin={admin} />}
      {tab === "Purchases" && <PurchasesTab admin={admin} />}
      {tab === "Members" && <MembersTab admin={admin} />}
      {tab === "Settings" && <SettingsTab />}
    </div>
  );
}

// ============================================================
// Listings
// ============================================================
function ListingsTab({ admin }: { admin: ReturnType<typeof useAdmin> }) {
  const [rejecting, setRejecting] = useState<StoreListing | null>(null);
  const [reason, setReason] = useState("");
  const sorted = [...admin.listings].sort((a, b) => (a.status === "pending" ? -1 : 1));

  if (admin.listings.length === 0) {
    return <EmptyState icon={<StoreIcon size={22} />} title="No listings yet" description="Submitted games will show up here for review." />;
  }

  return (
    <div className="space-y-2">
      {sorted.map((l) => (
        <Card key={l.id} className="p-4 flex items-center gap-4">
          <div className="w-12 h-16 rounded-md bg-surface-elevated overflow-hidden shrink-0">
            {l.cover_url && <img src={l.cover_url} className="w-full h-full object-cover" alt={l.title} />}
          </div>
          <div className="flex-1 min-w-0">
            <Link to={`/store/${l.id}`} className="font-semibold text-sm hover:text-accent truncate block">
              {l.title}
            </Link>
            <div className="text-xs text-text-muted mt-0.5">
              ₹{l.price_inr.toFixed(2)} · Submitted {format(new Date(l.created_at), "MMM d, h:mm a")}
            </div>
            {l.status === "rejected" && l.rejection_reason && (
              <div className="text-xs text-status-dnd mt-1">Rejected: {l.rejection_reason}</div>
            )}
          </div>
          <StatusPill status={l.status} />
          {l.status !== "approved" && (
            <Button size="sm" onClick={() => admin.approveListing(l.id)}>
              <Check size={13} /> Approve
            </Button>
          )}
          {l.status !== "rejected" && (
            <Button size="sm" variant="danger" onClick={() => { setRejecting(l); setReason(""); }}>
              <XIcon size={13} /> Reject
            </Button>
          )}
        </Card>
      ))}

      <Modal open={!!rejecting} onClose={() => setRejecting(null)} title={`Reject "${rejecting?.title ?? ""}"`}>
        <div className="space-y-3">
          <div>
            <Label htmlFor="reason">Reason (shown to the publisher)</Label>
            <Textarea id="reason" value={reason} onChange={(e) => setReason(e.target.value)} rows={3} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setRejecting(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={async () => {
                if (rejecting) await admin.rejectListing(rejecting.id, reason.trim());
                setRejecting(null);
              }}
            >
              Reject listing
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

// ============================================================
// Purchases
// ============================================================
function PurchasesTab({ admin }: { admin: ReturnType<typeof useAdmin> }) {
  const sorted = [...admin.purchases].sort((a, b) => (a.status === "pending" ? -1 : 1));
  const listingTitle = (id: string) => admin.listings.find((l) => l.id === id)?.title ?? "Listing";
  const memberName = (id: string) => admin.members.find((m) => m.id === id)?.username ?? "Unknown";

  if (admin.purchases.length === 0) {
    return <EmptyState icon={<IndianRupee size={22} />} title="No purchases yet" description="Buyer payment references will show up here." />;
  }

  return (
    <div className="space-y-2">
      {sorted.map((p) => (
        <Card key={p.id} className="p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="font-medium text-sm">{listingTitle(p.listing_id)}</div>
            <StatusPill status={p.status} />
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-text-secondary mb-2">
            <div>Buyer: {memberName(p.buyer_id)}</div>
            <div>Publisher: {memberName(p.publisher_id)}</div>
            <div>Amount: ₹{p.amount_inr.toFixed(2)}</div>
            <div className="font-mono">UTR: {p.utr_reference}</div>
          </div>
          <div className="text-xs text-text-muted mb-3">Submitted {format(new Date(p.created_at), "MMM d, h:mm a")}</div>
          {p.status === "pending" && (
            <div className="flex gap-2">
              <Button size="sm" onClick={() => admin.approvePurchase(p.id)}>
                <Check size={13} /> Confirm received &amp; grant game
              </Button>
              <Button size="sm" variant="danger" onClick={() => admin.rejectPurchase(p.id)}>
                <XIcon size={13} /> Reject
              </Button>
            </div>
          )}
        </Card>
      ))}
    </div>
  );
}

// ============================================================
// Members
// ============================================================
function MembersTab({ admin }: { admin: ReturnType<typeof useAdmin> }) {
  const [suspending, setSuspending] = useState<Profile | null>(null);
  const [reason, setReason] = useState("");

  return (
    <div>
      <div className="space-y-2">
        {admin.members.map((m) => (
          <Card key={m.id} className="p-3 flex items-center gap-3">
            <Avatar url={m.avatar_url} name={m.username} size={36} />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <Link to={`/profile/${m.id}`} className="font-medium text-sm hover:text-accent truncate">
                  {m.username}
                </Link>
                {m.role === "admin" && (
                  <span className="flex items-center gap-0.5 text-[10px] font-bold text-accent-gold bg-accent-gold/10 px-1.5 py-0.5 rounded-full">
                    <Crown size={10} /> Admin
                  </span>
                )}
                {m.is_suspended && (
                  <span className="text-[10px] font-bold text-status-dnd bg-status-dnd/10 px-1.5 py-0.5 rounded-full uppercase">
                    Suspended
                  </span>
                )}
              </div>
              <div className="text-xs text-text-muted">Joined {format(new Date(m.created_at), "MMM d, yyyy")}</div>
              {m.is_suspended && m.suspension_reason && (
                <div className="text-xs text-status-dnd mt-0.5">Reason: {m.suspension_reason}</div>
              )}
            </div>

            <button
              onClick={() => admin.setMemberRole(m.id, m.role === "admin" ? "user" : "admin")}
              className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-md border border-border hover:bg-surface-elevated transition-colors"
            >
              <Crown size={13} /> {m.role === "admin" ? "Remove admin" : "Make admin"}
            </button>

            {m.is_suspended ? (
              <Button size="sm" variant="secondary" onClick={() => admin.unsuspendMember(m.id)}>
                <ShieldOff size={13} /> Unsuspend
              </Button>
            ) : (
              <Button size="sm" variant="danger" onClick={() => { setSuspending(m); setReason(""); }}>
                <Ban size={13} /> Suspend
              </Button>
            )}
          </Card>
        ))}
      </div>

      <Modal open={!!suspending} onClose={() => setSuspending(null)} title={`Suspend ${suspending?.username ?? ""}`}>
        <div className="space-y-3">
          <p className="text-xs text-text-secondary">
            The member will be signed out immediately and blocked from signing back in, publishing, buying, or
            messaging until unsuspended.
          </p>
          <div>
            <Label htmlFor="sreason">Reason (shown to the member)</Label>
            <Textarea id="sreason" value={reason} onChange={(e) => setReason(e.target.value)} rows={3} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setSuspending(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={async () => {
                if (suspending) await admin.suspendMember(suspending.id, reason.trim());
                setSuspending(null);
              }}
            >
              Suspend member
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

// ============================================================
// Settings
// ============================================================
function SettingsTab() {
  const { settings, updateSettings } = useSiteSettings();
  const [maxUsers, setMaxUsers] = useState(settings?.max_users?.toString() ?? "");
  const [vpa, setVpa] = useState(settings?.store_upi_vpa ?? "");
  const [payeeName, setPayeeName] = useState(settings?.store_upi_payee_name ?? "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sync local form state the first time settings load.
  useEffect(() => {
    if (settings) {
      setMaxUsers(settings.max_users.toString());
      setVpa(settings.store_upi_vpa ?? "");
      setPayeeName(settings.store_upi_payee_name);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings === null]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError(null);
    const err = await updateSettings({
      max_users: parseInt(maxUsers, 10),
      store_upi_vpa: vpa.trim() || null,
      store_upi_payee_name: payeeName.trim() || "FC Games Studio",
    });
    setSaving(false);
    if (err) setError(err);
    else setSaved(true);
  }

  return (
    <Card className="p-6 max-w-lg">
      <div className="flex items-center gap-2 mb-4">
        <SettingsIcon size={16} className="text-text-secondary" />
        <h2 className="font-semibold text-sm">Store settings</h2>
      </div>
      <form onSubmit={handleSave} className="space-y-4">
        <div>
          <Label htmlFor="maxUsers">Member cap</Label>
          <Input id="maxUsers" type="number" min="1" value={maxUsers} onChange={(e) => setMaxUsers(e.target.value)} required />
          <p className="text-xs text-text-muted mt-1">New sign-ups are blocked once the server has this many members.</p>
        </div>
        <div>
          <Label htmlFor="vpa">Store UPI VPA</Label>
          <Input id="vpa" value={vpa} onChange={(e) => setVpa(e.target.value)} placeholder="yourstore@upi" />
          <p className="text-xs text-text-muted mt-1">All purchases across every listing pay into this single account.</p>
        </div>
        <div>
          <Label htmlFor="payee">Payee display name</Label>
          <Input id="payee" value={payeeName} onChange={(e) => setPayeeName(e.target.value)} placeholder="FC Games Studio" />
        </div>
        {error && <p className="text-sm text-status-dnd">{error}</p>}
        <div className="flex items-center gap-3">
          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save settings"}
          </Button>
          {saved && <span className="text-xs text-status-online flex items-center gap-1"><CheckCircle2 size={13} /> Saved</span>}
        </div>
      </form>
    </Card>
  );
}

// ============================================================
// Shared
// ============================================================
function StatusPill({ status }: { status: "pending" | "approved" | "rejected" | "paid" }) {
  const map = {
    pending: { cls: "bg-status-away/15 text-status-away", icon: Clock, label: "Pending" },
    approved: { cls: "bg-status-online/15 text-status-online", icon: CheckCircle2, label: "Approved" },
    paid: { cls: "bg-status-online/15 text-status-online", icon: CheckCircle2, label: "Paid" },
    rejected: { cls: "bg-status-dnd/15 text-status-dnd", icon: XCircle, label: "Rejected" },
  } as const;
  const { cls, icon: Icon, label } = map[status];
  return (
    <span className={cn("flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase shrink-0", cls)}>
      <Icon size={11} /> {label}
    </span>
  );
}