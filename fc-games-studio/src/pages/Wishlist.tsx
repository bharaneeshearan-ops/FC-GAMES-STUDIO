import { useState } from "react";
import { Plus, Heart, Pencil, Trash2, ArrowRightCircle, Gamepad2, IndianRupee, ShoppingCart } from "lucide-react";
import { Link } from "react-router-dom";
import { useWishlist } from "@/hooks/useWishlist";
import { useStoreListings } from "@/hooks/useStoreListings";
import { AddWishlistModal } from "@/components/wishlist/AddWishlistModal";
import { Card, EmptyState, Modal } from "@/components/ui/Primitives";
import { Input, Label } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { formatCountdown } from "@/lib/format";
import type { StoreListing, WishlistItem } from "@/lib/types";

function isUpcomingListing(listing: StoreListing | undefined): boolean {
  return !!listing?.release_date && new Date(listing.release_date) > new Date();
}

export default function Wishlist() {
  const { items, loading, addItem, updateItem, removeItem, moveToLibrary } = useWishlist();
  const { listings } = useStoreListings();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<WishlistItem | null>(null);
  const [movingItem, setMovingItem] = useState<WishlistItem | null>(null);
  const [exePath, setExePath] = useState("");

  async function handleSave(data: Pick<WishlistItem, "name"> & Partial<WishlistItem>) {
    if (editingItem) {
      const { id, ...patch } = data as WishlistItem;
      await updateItem(editingItem.id, patch);
      setEditingItem(null);
    } else {
      await addItem(data);
    }
  }

  async function handleConfirmMove(e: React.FormEvent) {
    e.preventDefault();
    if (!movingItem || !exePath.trim()) return;
    await moveToLibrary(movingItem, exePath.trim());
    setMovingItem(null);
    setExePath("");
  }

  const sorted = [...items].sort((a, b) => {
    if (!a.release_date) return 1;
    if (!b.release_date) return -1;
    return new Date(a.release_date).getTime() - new Date(b.release_date).getTime();
  });

  return (
    <div className="max-w-6xl mx-auto px-8 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <div className="flex items-center gap-2">
            <Link to="/library" className="text-text-secondary hover:text-text-primary text-sm">
              Library
            </Link>
            <span className="text-text-muted text-sm">/</span>
            <h1 className="text-2xl font-bold tracking-tight">Wishlist</h1>
          </div>
          <p className="text-text-secondary text-sm mt-1">{items.length} games you're watching for</p>
        </div>
        <Button onClick={() => { setEditingItem(null); setModalOpen(true); }}>
          <Plus size={16} /> Add to Wishlist
        </Button>
      </div>

      {loading ? (
        <div className="text-sm text-text-muted">Loading wishlist...</div>
      ) : sorted.length === 0 ? (
        <EmptyState
          icon={<Heart size={22} />}
          title="Your wishlist is empty"
          description="Track upcoming games and get a countdown to their release date."
          action={
            <Button size="sm" onClick={() => setModalOpen(true)}>
              <Plus size={14} /> Add a game
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-4 gap-4">
          {sorted.map((item) => {
            if (item.listing_id) {
              const liveListing = listings.find((l) => l.id === item.listing_id);
              const releaseDate = liveListing?.release_date ?? item.release_date;
              const released = releaseDate ? new Date(releaseDate) <= new Date() : true;
              const stillAvailable = !!liveListing;
              return (
                <Link key={item.id} to={stillAvailable ? `/store/${item.listing_id}` : "#"}>
                  <Card className="overflow-hidden group relative hover:border-[#c2c9d4] transition-colors">
                    <div className="aspect-[3/4] w-full bg-surface-elevated relative overflow-hidden">
                      {item.cover_url ? (
                        <img src={item.cover_url} alt={item.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-text-muted">
                          <Gamepad2 size={28} />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-transparent" />

                      {releaseDate && (
                        <span
                          className={`absolute top-2 left-2 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            released ? "bg-status-online text-white" : "bg-accent-gold text-black"
                          }`}
                        >
                          {formatCountdown(releaseDate)}
                        </span>
                      )}
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          removeItem(item.id);
                        }}
                        aria-label="Remove from wishlist"
                        className="absolute top-2 right-2 w-7 h-7 rounded-full flex items-center justify-center bg-accent text-white"
                      >
                        <Heart size={13} fill="currentColor" />
                      </button>

                      <div className="absolute inset-x-0 bottom-0 p-3">
                        <div className="font-bold text-sm truncate mb-0.5">{item.name}</div>
                        {liveListing ? (
                          <div className="flex items-center gap-0.5 text-accent-gold font-semibold text-sm mb-2">
                            <IndianRupee size={12} />
                            {liveListing.price_inr.toFixed(2)}
                          </div>
                        ) : (
                          <div className="text-[11px] text-text-muted mb-2">No longer in the Store</div>
                        )}
                        {stillAvailable && !isUpcomingListing(liveListing) && (
                          <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                            <div className="flex items-center justify-center gap-1.5 text-xs font-semibold bg-accent text-white rounded-md py-1.5">
                              <ShoppingCart size={12} /> View &amp; Buy
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </Card>
                </Link>
              );
            }

            const released = item.release_date ? new Date(item.release_date) <= new Date() : false;
            return (
              <Card key={item.id} className="overflow-hidden group relative">
                <div className="aspect-[3/4] w-full bg-surface-elevated relative overflow-hidden">
                  {item.cover_url ? (
                    <img src={item.cover_url} alt={item.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-text-muted">
                      <Gamepad2 size={28} />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-transparent" />

                  {item.release_date && (
                    <span
                      className={`absolute top-2 left-2 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        released ? "bg-status-online text-white" : "bg-accent-gold text-black"
                      }`}
                    >
                      {formatCountdown(item.release_date)}
                    </span>
                  )}

                  <div className="absolute inset-x-0 bottom-0 p-3">
                    <div className="font-bold text-sm truncate mb-0.5">{item.name}</div>
                    {item.genre && <div className="text-[11px] text-text-secondary mb-2 truncate">{item.genre}</div>}

                    <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      {released && (
                        <Button size="sm" onClick={() => setMovingItem(item)} className="flex-1">
                          <ArrowRightCircle size={13} /> I own this
                        </Button>
                      )}
                      <button
                        onClick={() => { setEditingItem(item); setModalOpen(true); }}
                        className="p-2 rounded-md bg-black/40 hover:bg-black/60 text-white"
                        aria-label="Edit"
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        onClick={() => removeItem(item.id)}
                        className="p-2 rounded-md bg-black/40 hover:bg-status-dnd/60 text-white"
                        aria-label="Remove"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <AddWishlistModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditingItem(null); }}
        onSave={handleSave}
        editingItem={editingItem}
      />

      <Modal open={!!movingItem} onClose={() => setMovingItem(null)} title={`Add "${movingItem?.name}" to your library`}>
        <form onSubmit={handleConfirmMove} className="space-y-4">
          <p className="text-sm text-text-secondary">
            This moves the game out of your wishlist and into your library. Just point it at the local install.
          </p>
          <div>
            <Label htmlFor="movePath">Local .exe path</Label>
            <Input
              id="movePath"
              value={exePath}
              onChange={(e) => setExePath(e.target.value)}
              placeholder="C:\Games\SilkSong\silksong.exe"
              className="font-mono text-xs"
              required
              autoFocus
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setMovingItem(null)}>
              Cancel
            </Button>
            <Button type="submit">Move to library</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}