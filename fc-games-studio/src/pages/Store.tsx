import { useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Store as StoreIcon, Gamepad2, IndianRupee, Pencil, Trash2, Rocket, Clock, CheckCircle2, XCircle, Heart, ShoppingCart } from "lucide-react";
import { useStoreListings } from "@/hooks/useStoreListings";
import { usePurchases } from "@/hooks/usePurchases";
import { useWishlist } from "@/hooks/useWishlist";
import { useCart } from "@/hooks/useCart";
import { ListingEditorModal } from "@/components/store/ListingEditorModal";
import { Card, EmptyState } from "@/components/ui/Primitives";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { format } from "date-fns";
import { formatCountdown } from "@/lib/format";
import { AGE_RATING_INFO, requiresAgeGate } from "@/lib/ageRating";
import type { ListingStatus, StoreListing } from "@/lib/types";

const tabs = ["Browse", "My Listings", "Sales"] as const;
type Tab = (typeof tabs)[number];

const statusBadge: Record<ListingStatus, string> = {
  pending: "bg-status-away/15 text-status-away",
  approved: "bg-status-online/15 text-status-online",
  rejected: "bg-status-dnd/15 text-status-dnd",
};

const statusLabel: Record<ListingStatus, string> = {
  pending: "Pending review",
  approved: "Live in Store",
  rejected: "Rejected",
};

export default function Store() {
  const [tab, setTab] = useState<Tab>("Browse");
  const { listings, myListings, createListing, updateListing, removeListing } = useStoreListings();
  const { mySales } = usePurchases();
  const { isWishlisted, toggleWishlistListing } = useWishlist();
  const { isInCart, toggleCart } = useCart();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingListing, setEditingListing] = useState<StoreListing | null>(null);

  async function handleSave(data: Pick<StoreListing, "title" | "price_inr"> & Partial<StoreListing>) {
    if (editingListing) {
      const { id, ...patch } = data as StoreListing;
      return updateListing(editingListing.id, patch);
    }
    return createListing(data);
  }

  const pendingSales = mySales.filter((s) => s.status === "pending");

  return (
    <div className="max-w-6xl mx-auto px-8 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Store</h1>
          <p className="text-text-secondary text-sm mt-1">Buy games from other publishers, or submit your own for review.</p>
        </div>
        <Button onClick={() => { setEditingListing(null); setModalOpen(true); }}>
          <Plus size={16} /> Submit a Game
        </Button>
      </div>

      <div className="flex items-center gap-1 border-b border-border mb-6">
        {tabs.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              "px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors",
              tab === t ? "border-accent text-text-primary" : "border-transparent text-text-secondary hover:text-text-primary"
            )}
          >
            {t}
            {t === "Sales" && pendingSales.length > 0 && (
              <span className="ml-1.5 text-[10px] font-bold bg-accent text-white rounded-full px-1.5 py-0.5">
                {pendingSales.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {tab === "Browse" &&
        (listings.length === 0 ? (
          <EmptyState icon={<StoreIcon size={22} />} title="No games published yet" description="Approved listings will show up here." />
        ) : (
          <div className="grid grid-cols-4 gap-4">
            {listings.map((l) => {
              const upcoming = l.release_date && new Date(l.release_date) > new Date();
              return (
                <Link key={l.id} to={`/store/${l.id}`}>
                  <Card className="overflow-hidden group hover:border-[#c2c9d4] transition-colors">
                    <div className="aspect-[3/4] bg-surface-elevated relative overflow-hidden">
                      {l.cover_url ? (
                        <img
                          src={l.cover_url}
                          alt={l.title}
                          className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 ${upcoming ? "opacity-60 saturate-50" : ""}`}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-text-muted">
                          <Gamepad2 size={28} />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/5 to-transparent" />
                      {upcoming && (
                        <span className="absolute top-2 left-2 text-[10px] font-bold text-black bg-accent-gold px-2 py-0.5 rounded-full">
                          {formatCountdown(l.release_date!)}
                        </span>
                      )}
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          toggleWishlistListing(l);
                        }}
                        aria-label={isWishlisted(l.id) ? "Remove from wishlist" : "Add to wishlist"}
                        className={cn(
                          "absolute top-2 right-2 w-7 h-7 rounded-full flex items-center justify-center transition-colors",
                          isWishlisted(l.id) ? "bg-accent text-white" : "bg-black/50 text-white hover:bg-black/70"
                        )}
                      >
                        <Heart size={13} fill={isWishlisted(l.id) ? "currentColor" : "none"} />
                      </button>
                      {requiresAgeGate(l.age_rating) && (
                        <span className="absolute top-2 right-11 text-[10px] font-bold text-white bg-status-dnd/90 px-1.5 py-0.5 rounded-full">
                          {AGE_RATING_INFO[l.age_rating].badge}
                        </span>
                      )}
                      <div className="absolute inset-x-0 bottom-0 p-3">
                        <div className="font-bold text-sm text-white truncate">{l.title}</div>
                        <div className="flex items-center justify-between gap-2 mt-0.5">
                          <div className="flex items-center gap-0.5 text-accent-gold font-semibold text-sm">
                            <IndianRupee size={13} />
                            {l.price_inr.toFixed(2)}
                          </div>
                          {!upcoming && (
                            <button
                              onClick={(e) => {
                                e.preventDefault();
                                toggleCart(l);
                              }}
                              className={cn(
                                "flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-md transition-colors shrink-0",
                                isInCart(l.id) ? "bg-accent text-white" : "bg-white/15 text-white hover:bg-white/25"
                              )}
                            >
                              <ShoppingCart size={11} />
                              {isInCart(l.id) ? "In Cart" : "Add"}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        ))}

      {tab === "My Listings" &&
        (myListings.length === 0 ? (
          <EmptyState
            icon={<StoreIcon size={22} />}
            title="You haven't submitted anything"
            description="Submit a game for sale — set a price and add screenshots or a trailer. An admin reviews it before it goes live."
            action={
              <Button size="sm" onClick={() => setModalOpen(true)}>
                <Plus size={14} /> Submit a Game
              </Button>
            }
          />
        ) : (
          <div className="space-y-2">
            {myListings.map((l) => {
              const upcoming = l.release_date && new Date(l.release_date) > new Date();
              return (
                <div key={l.id} className="flex items-center gap-4 p-3 rounded-lg bg-surface border border-border">
                  <div className="w-12 h-16 rounded-md bg-surface-elevated overflow-hidden shrink-0">
                    {l.cover_url && <img src={l.cover_url} className="w-full h-full object-cover" alt={l.title} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sm truncate">{l.title}</div>
                    <div className="text-xs text-text-muted flex items-center gap-1.5 flex-wrap mt-0.5">
                      <span>₹{l.price_inr.toFixed(2)}</span>
                      <span className={cn("text-[10px] font-bold px-1.5 py-0.5 rounded-full uppercase", statusBadge[l.status])}>
                        {statusLabel[l.status]}
                      </span>
                      {requiresAgeGate(l.age_rating) && <span>· {AGE_RATING_INFO[l.age_rating].label}</span>}
                      {upcoming && <span>· {formatCountdown(l.release_date!)}</span>}
                    </div>
                    {l.status === "rejected" && l.rejection_reason && (
                      <div className="text-xs text-status-dnd mt-1">Reason: {l.rejection_reason}</div>
                    )}
                  </div>
                  {upcoming && (
                    <button
                      onClick={() => updateListing(l.id, { release_date: null })}
                      className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-md border border-accent/40 text-accent hover:bg-accent/5 transition-colors"
                      title="Make this available for purchase right now"
                    >
                      <Rocket size={13} /> Release Now
                    </button>
                  )}
                  <button
                    onClick={() => { setEditingListing(l); setModalOpen(true); }}
                    className="p-2 text-text-secondary hover:text-text-primary"
                  >
                    <Pencil size={14} />
                  </button>
                  <button onClick={() => removeListing(l.id)} className="p-2 text-text-secondary hover:text-status-dnd">
                    <Trash2 size={14} />
                  </button>
                </div>
              );
            })}
          </div>
        ))}

      {tab === "Sales" &&
        (mySales.length === 0 ? (
          <EmptyState icon={<IndianRupee size={22} />} title="No sales yet" description="Purchases of your games will show up here once buyers submit a payment reference." />
        ) : (
          <div className="space-y-2">
            {mySales.map((s) => {
              const listing = myListings.find((l) => l.id === s.listing_id);
              return (
                <Card key={s.id} className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="font-medium text-sm">{listing?.title ?? "Listing"}</div>
                    <span
                      className={cn(
                        "flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase",
                        s.status === "paid" && "bg-status-online/15 text-status-online",
                        s.status === "pending" && "bg-status-away/15 text-status-away",
                        s.status === "rejected" && "bg-status-dnd/15 text-status-dnd"
                      )}
                    >
                      {s.status === "paid" && <CheckCircle2 size={11} />}
                      {s.status === "pending" && <Clock size={11} />}
                      {s.status === "rejected" && <XCircle size={11} />}
                      {s.status}
                    </span>
                  </div>
                  <div className="text-xs text-text-secondary mb-1">Amount: ₹{s.amount_inr.toFixed(2)}</div>
                  <div className="text-xs text-text-secondary mb-1 font-mono">UTR: {s.utr_reference}</div>
                  <div className="text-xs text-text-muted">Submitted {format(new Date(s.created_at), "MMM d, h:mm a")}</div>
                  {s.status === "pending" && (
                    <p className="text-xs text-text-muted mt-2">Waiting on an admin to verify this payment.</p>
                  )}
                </Card>
              );
            })}
          </div>
        ))}

      <ListingEditorModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditingListing(null); }}
        onSave={handleSave}
        editingListing={editingListing}
      />
    </div>
  );
}