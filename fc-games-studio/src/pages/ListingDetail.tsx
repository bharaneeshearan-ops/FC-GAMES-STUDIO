import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { IndianRupee, Gamepad2, ShoppingCart, Clock, CheckCircle2, XCircle, Rocket, Heart, Gift, Download } from "lucide-react";
import { formatCountdown } from "@/lib/format";
import { supabase } from "@/lib/supabase";
import { useStoreListings } from "@/hooks/useStoreListings";
import { usePurchases } from "@/hooks/usePurchases";
import { useWishlist } from "@/hooks/useWishlist";
import { useCart } from "@/hooks/useCart";
import { useAuthStore } from "@/store/authStore";
import { BuyModal } from "@/components/store/BuyModal";
import { AgeGate } from "@/components/store/AgeGate";
import { Card } from "@/components/ui/Primitives";
import { useGames } from "@/hooks/useGames";
import { isDesktopApp, useGameInstall } from "@/hooks/useDesktopLauncher";
import { useEarlyAccess } from "@/hooks/useEarlyAccess";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { cn } from "@/lib/cn";
import { AGE_RATING_INFO, isLocallyVerified, isOldEnough, markLocallyVerified, requiresAgeGate } from "@/lib/ageRating";
import type { Profile, StoreListing } from "@/lib/types";

function getYouTubeEmbed(url: string): string | null {
  const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{11})/);
  return match ? `https://www.youtube.com/embed/${match[1]}` : null;
}

export default function ListingDetail() {
  const { listingId } = useParams();
  const userId = useAuthStore((s) => s.session?.user.id);
  const profile = useAuthStore((s) => s.profile);
  const refreshProfile = useAuthStore((s) => s.refreshProfile);
  const { listings, myListings, updateListing } = useStoreListings();
  const { myPurchases, submitPurchase, claimFreeGame } = usePurchases();
  const { isWishlisted, toggleWishlistListing } = useWishlist();
  const { isInCart, toggleCart } = useCart();
  const { games, addGame } = useGames();
  const [listing, setListing] = useState<StoreListing | null>(null);
  const [publisher, setPublisher] = useState<Profile | null>(null);
  const [buyOpen, setBuyOpen] = useState(false);
  const [activeShot, setActiveShot] = useState(0);
  const [ageVerified, setAgeVerified] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);
  const { progress: installProgress, install } = useGameInstall(listingId ?? "");
  const [installing, setInstalling] = useState(false);
  const { grants: earlyAccessGrants, myGrantedListingIds, grantAccess, revokeAccess } = useEarlyAccess(listingId);
  const [grantUsername, setGrantUsername] = useState("");
  const [granting, setGranting] = useState(false);
  const [grantError, setGrantError] = useState<string | null>(null);
  const hasEarlyAccess = !!listing && myGrantedListingIds.has(listing.id);
  const installedGame = listing
    ? games.find((g) => g.notes === "Purchased from the Store" && g.name === listing.title)
    : undefined;

  async function handleGrantAccess() {
    if (!listing) return;
    setGranting(true);
    setGrantError(null);
    const err = await grantAccess({ id: listing.id, publisher_id: listing.publisher_id, title: listing.title }, grantUsername);
    if (err) setGrantError(err);
    else setGrantUsername("");
    setGranting(false);
  }

  async function handleInstall() {
    if (!listing?.download_url) return;
    setInstalling(true);
    const result = await install(listing.title, listing.download_url, listing.cover_url);
    if (result.success) {
      await addGame({
        name: listing.title,
        exe_path: result.exePath,
        cover_url: listing.cover_url,
        genre: listing.genre,
        notes: "Purchased from the Store",
      });
    }
    setInstalling(false);
  }

  useEffect(() => {
    const found = [...listings, ...myListings].find((l) => l.id === listingId);
    if (found) {
      setListing(found);
      return;
    }
    if (listingId) {
      supabase.from("store_listings").select("*").eq("id", listingId).single().then(({ data }) => setListing(data as StoreListing));
    }
  }, [listingId, listings, myListings]);

  useEffect(() => {
    if (!listing) return;
    supabase.from("profiles").select("*").eq("id", listing.publisher_id).single().then(({ data }) => setPublisher(data as Profile));
  }, [listing]);

  useEffect(() => {
    if (!listing) return;
    if (!requiresAgeGate(listing.age_rating)) {
      setAgeVerified(true);
    } else if (profile?.birth_date && isOldEnough(listing.age_rating, profile.birth_date)) {
      setAgeVerified(true);
    } else if (isLocallyVerified(listing.id)) {
      setAgeVerified(true);
    } else {
      setAgeVerified(false);
    }
  }, [listing, profile]);

  if (!listing) return <div className="px-8 py-8 text-sm text-text-muted">Loading listing...</div>;

  async function handleAgeVerified(birthDateIso: string) {
    markLocallyVerified(listing!.id);
    if (userId && !profile?.birth_date) {
      await supabase.from("profiles").update({ birth_date: birthDateIso }).eq("id", userId);
      await refreshProfile();
    }
    setAgeVerified(true);
  }

  if (!ageVerified) {
    return (
      <div className="max-w-4xl mx-auto px-8 py-8">
        <Link to="/store" className="text-sm text-text-secondary hover:text-text-primary">
          ← Back to Store
        </Link>
        <div className="mt-4">
          <AgeGate title={listing.title} coverUrl={listing.cover_url} ageRating={listing.age_rating} onVerified={handleAgeVerified} />
        </div>
      </div>
    );
  }

  const existingPurchase = myPurchases.find((p) => p.listing_id === listing.id);
  const isOwnListing = userId === listing.publisher_id;
  const isUpcoming = !!listing.release_date && new Date(listing.release_date) > new Date();
  const isFree = listing.price_inr === 0;
  const embed = listing.trailer_url ? getYouTubeEmbed(listing.trailer_url) : null;

  async function handleClaimFree() {
    setClaiming(true);
    setClaimError(null);
    const err = await claimFreeGame({ listingId: listing!.id, publisherId: listing!.publisher_id });
    setClaiming(false);
    if (err) setClaimError(err);
  }

  return (
    <div className="max-w-4xl mx-auto px-8 py-8">
      <Link to="/store" className="text-sm text-text-secondary hover:text-text-primary">
        ← Back to Store
      </Link>

      <div className="grid grid-cols-2 gap-8 mt-4">
        <div>
          <div className="aspect-video rounded-card overflow-hidden bg-surface-elevated mb-3">
            {embed ? (
              <iframe src={embed} className="w-full h-full" allowFullScreen title="Trailer" />
            ) : listing.trailer_url ? (
              <video src={listing.trailer_url} controls className="w-full h-full object-cover" />
            ) : listing.screenshots[activeShot] || listing.cover_url ? (
              <img
                src={listing.screenshots[activeShot] ?? listing.cover_url ?? undefined}
                alt={listing.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-text-muted">
                <Gamepad2 size={32} />
              </div>
            )}
          </div>

          {listing.screenshots.length > 0 && (
            <div className="grid grid-cols-5 gap-2">
              {listing.screenshots.map((url, i) => (
                <button
                  key={url}
                  onClick={() => setActiveShot(i)}
                  className={`aspect-video rounded-md overflow-hidden border-2 transition-colors ${
                    activeShot === i ? "border-accent" : "border-transparent"
                  }`}
                >
                  <img src={url} alt={`Screenshot ${i + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <h1 className="text-2xl font-bold tracking-tight mb-1">{listing.title}</h1>
          {publisher && (
            <Link to={`/profile/${publisher.id}`} className="text-sm text-accent hover:text-accent-hover">
              by {publisher.username}
            </Link>
          )}
          <div className="flex items-center gap-2 mt-3">
          {listing.genre && <div className="text-xs text-text-secondary bg-surface-elevated inline-block px-2 py-1 rounded-full mt-3">{listing.genre}</div>}
          {requiresAgeGate(listing.age_rating) && (
              <div className="text-xs font-semibold text-status-dnd bg-status-dnd/10 inline-block px-2 py-1 rounded-full">
                {AGE_RATING_INFO[listing.age_rating].label}
              </div>
            )}
          </div>

          <p className="text-sm text-text-secondary mt-4 whitespace-pre-line">{listing.description}</p>

          <Card className="p-5 mt-6 overflow-hidden relative">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-accent to-accent-gold" />
            <div className="flex items-baseline gap-2 mb-4">
              <span className="text-xs uppercase tracking-wide text-text-muted">Price</span>
              {isFree ? (
                <span className="ml-auto text-lg font-bold text-status-online">Free</span>
              ) : (
                <div className="flex items-center gap-0.5 text-2xl font-bold ml-auto">
                  <IndianRupee size={20} />
                  {listing.price_inr.toFixed(2)}
                </div>
              )}
            </div>

              {isOwnListing ? (
              isUpcoming ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm text-accent-gold bg-accent-gold/10 rounded-md px-3 py-2">
                    <Clock size={15} /> {formatCountdown(listing.release_date!)}
                  </div>
                  <Button className="w-full" variant="secondary" onClick={() => updateListing(listing.id, { release_date: null })}>
                    <Rocket size={15} /> Release Now
                  </Button>

                  <div className="border-t border-border pt-3">
                    <p className="text-xs uppercase tracking-wide text-text-muted mb-2">
                      Early Access — give a streamer/tester access before launch
                    </p>
                    <div className="flex gap-2">
                      <Input
                        value={grantUsername}
                        onChange={(e) => setGrantUsername(e.target.value)}
                        placeholder="Enter a username"
                        onKeyDown={(e) => e.key === "Enter" && handleGrantAccess()}
                      />
                      <Button onClick={handleGrantAccess} disabled={granting || !grantUsername.trim()}>
                        {granting ? "Adding…" : "Grant"}
                      </Button>
                    </div>
                    {grantError && <p className="text-xs text-status-dnd mt-1.5">{grantError}</p>}
                    {earlyAccessGrants.length > 0 && (
                      <ul className="mt-3 space-y-1.5">
                        {earlyAccessGrants.map((g) => (
                          <li key={g.id} className="flex items-center justify-between text-sm bg-surface-elevated rounded-md px-3 py-1.5">
                            <span className="text-text-secondary">{g.grantee_username}</span>
                            <button
                              onClick={() => revokeAccess(g)}
                              className="text-xs text-status-dnd hover:underline"
                            >
                              Revoke
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-text-muted">This is your own listing.</p>
              )
            ) : isUpcoming && !hasEarlyAccess ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-accent-gold bg-accent-gold/10 rounded-md px-3 py-2">
                  <Clock size={15} /> {formatCountdown(listing.release_date!)}
                </div>
                <button
                  onClick={() => toggleWishlistListing(listing)}
                  className={cn(
                    "w-full flex items-center justify-center gap-2 text-sm font-semibold rounded-lg py-2.5 border transition-colors",
                    isWishlisted(listing.id)
                      ? "border-accent bg-accent/10 text-accent"
                      : "border-border hover:border-accent/40 text-text-secondary hover:text-text-primary"
                  )}
                >
                  <Heart size={15} fill={isWishlisted(listing.id) ? "currentColor" : "none"} />
                  {isWishlisted(listing.id) ? "On your wishlist" : "Add to Wishlist"}
                </button>
              </div>
                       ) : existingPurchase ? (
              <div className="space-y-2">
                {isUpcoming && hasEarlyAccess && (
                  <div className="flex items-center gap-2 text-sm text-accent bg-accent/10 rounded-md px-3 py-2">
                    <Rocket size={15} /> You have Early Access — releases {formatCountdown(listing.release_date!)}
                  </div>
                )}
                <PurchaseStatusBanner status={existingPurchase.status} />
                {existingPurchase.status === "paid" && (
                  <>
                    {isDesktopApp && listing.download_url ? (
                      installedGame ? (
                        <Link to="/library">
                          <Button className="w-full">Play from Library</Button>
                        </Link>
                      ) : installing ? (
                        <div className="space-y-1.5">
                          <div className="h-2 w-full rounded-full bg-surface-elevated overflow-hidden">
                            <div
                              className="h-full bg-accent transition-all duration-300"
                              style={{
                                width: `${installProgress?.percent ?? (installProgress?.phase === "extracting" ? 100 : 0)}%`,
                              }}
                            />
                          </div>
                          <p className="text-xs text-text-secondary text-center">
                            {installProgress?.phase === "extracting"
                              ? "Extracting…"
                              : installProgress?.phase === "error"
                              ? installProgress.error
                              : `Downloading… ${installProgress?.percent ?? 0}%`}
                          </p>
                        </div>
                      ) : (
                        <Button className="w-full" onClick={handleInstall}>
                          <Download size={15} /> Install
                        </Button>
                      )
                    ) : (
                      listing.download_url && (
                        <a href={listing.download_url} download target="_blank" rel="noopener noreferrer" className="block">
                          <Button className="w-full">
                            <Download size={15} /> Download Game
                          </Button>
                        </a>
                      )
                    )}
                    <Link to="/library">
                      <Button className="w-full" variant="secondary">
                        Go to Library
                      </Button>
                    </Link>
                  </>
                )}
              </div>
            ) : isFree ? (
              <div className="space-y-2">
                <Button className="w-full" onClick={handleClaimFree} disabled={claiming}>
                  <Gift size={15} /> {claiming ? "Adding to library..." : "Get"}
                </Button>
                {claimError && <p className="text-xs text-status-dnd">{claimError}</p>}
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex gap-2">
                  <Button
                    className="flex-1"
                    variant={isInCart(listing.id) ? "secondary" : "primary"}
                    onClick={() => toggleCart(listing)}
                  >
                    <ShoppingCart size={15} /> {isInCart(listing.id) ? "In Cart" : "Add to Cart"}
                  </Button>
                  <button
                    onClick={() => toggleWishlistListing(listing)}
                    aria-label={isWishlisted(listing.id) ? "Remove from wishlist" : "Add to wishlist"}
                    className={cn(
                      "w-11 shrink-0 flex items-center justify-center rounded-lg border transition-colors",
                      isWishlisted(listing.id)
                        ? "border-accent bg-accent/10 text-accent"
                        : "border-border hover:border-accent/40 text-text-secondary hover:text-text-primary"
                    )}
                  >
                    <Heart size={16} fill={isWishlisted(listing.id) ? "currentColor" : "none"} />
                  </button>
                </div>
                {isInCart(listing.id) ? (
                  <Link to="/cart" className="block text-center text-xs text-accent hover:text-accent-hover font-medium">
                    Go to Cart to checkout →
                  </Link>
                ) : (
                  <button
                    onClick={() => setBuyOpen(true)}
                    className="block w-full text-center text-xs text-text-secondary hover:text-text-primary"
                  >
                    Buy Now (skip cart)
                  </button>
                )}
              </div>
            )}
          </Card>
        </div>
      </div>

      <BuyModal
        open={buyOpen}
        onClose={() => setBuyOpen(false)}
        listing={listing}
        onSubmit={(utr) =>
          submitPurchase({ listingId: listing.id, publisherId: listing.publisher_id, amount: listing.price_inr, utrReference: utr })
        }
      />
    </div>
  );
}

function PurchaseStatusBanner({ status }: { status: "pending" | "paid" | "rejected" }) {
  if (status === "paid") {
    return (
      <div className="flex items-center gap-2 text-sm text-status-online">
        <CheckCircle2 size={16} /> You own this game
      </div>
    );
  }
  if (status === "rejected") {
    return (
      <div className="flex items-center gap-2 text-sm text-status-dnd">
        <XCircle size={16} /> Payment couldn't be verified
      </div>
    );
  }
  return (
    <div className="flex items-center gap-2 text-sm text-status-away">
      <Clock size={16} /> Waiting for the store to verify your payment
    </div>
  );
}