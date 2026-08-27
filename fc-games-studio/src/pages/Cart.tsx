import { Link } from "react-router-dom";
import { ShoppingCart, Trash2, IndianRupee, Gamepad2 } from "lucide-react";
import { useState } from "react";
import { useCart } from "@/hooks/useCart";
import { usePurchases } from "@/hooks/usePurchases";
import { CartCheckoutModal } from "@/components/store/CartCheckoutModal";
import { Card, EmptyState } from "@/components/ui/Primitives";
import { Button } from "@/components/ui/Button";

export default function Cart() {
  const { items, loading, removeFromCart, clearItems, total } = useCart();
  const { submitCartCheckout } = usePurchases();
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const validItems = items.filter((i) => i.listing);

  async function handleCheckout(utr: string) {
    const err = await submitCartCheckout({
      items: validItems.map((i) => ({
        listingId: i.listing_id,
        publisherId: i.listing!.publisher_id,
        amount: i.listing!.price_inr,
      })),
      utrReference: utr,
    });
    if (!err) await clearItems(validItems.map((i) => i.listing_id));
    return err;
  }

  return (
    <div className="max-w-3xl mx-auto px-8 py-8">
      <div className="flex items-center gap-2 mb-1">
        <ShoppingCart size={20} className="text-accent" />
        <h1 className="text-2xl font-bold tracking-tight">Cart</h1>
      </div>
      <p className="text-text-secondary text-sm mb-6">
        {items.length === 0 ? "Nothing here yet." : `${items.length} game${items.length === 1 ? "" : "s"} ready to check out.`}
      </p>

      {loading ? (
        <div className="text-sm text-text-muted">Loading cart...</div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<ShoppingCart size={22} />}
          title="Your cart is empty"
          description="Browse the Store and add games to your cart."
          action={
            <Link to="/store">
              <Button size="sm">Go to Store</Button>
            </Link>
          }
        />
      ) : (
        <>
          <div className="space-y-2 mb-6">
            {items.map((item) => (
              <Card key={item.id} className="p-3 flex items-center gap-3">
                <div className="w-12 h-16 rounded-md bg-surface-elevated overflow-hidden shrink-0">
                  {item.listing?.cover_url ? (
                    <img src={item.listing.cover_url} className="w-full h-full object-cover" alt={item.listing.title} />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-text-muted">
                      <Gamepad2 size={18} />
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  {item.listing ? (
                    <>
                      <Link to={`/store/${item.listing_id}`} className="font-semibold text-sm hover:text-accent truncate block">
                        {item.listing.title}
                      </Link>
                      <div className="flex items-center gap-0.5 text-xs text-text-secondary mt-0.5">
                        <IndianRupee size={11} />
                        {item.listing.price_inr.toFixed(2)}
                      </div>
                    </>
                  ) : (
                    <span className="text-sm text-text-muted">This listing is no longer available</span>
                  )}
                </div>
                <button
                  onClick={() => removeFromCart(item.listing_id)}
                  className="p-2 text-text-secondary hover:text-status-dnd"
                  aria-label="Remove from cart"
                >
                  <Trash2 size={15} />
                </button>
              </Card>
            ))}
          </div>

          <Card className="p-4 flex items-center justify-between sticky bottom-6">
            <div>
              <div className="text-xs text-text-muted">Total</div>
              <div className="flex items-center gap-0.5 text-xl font-bold">
                <IndianRupee size={17} />
                {total.toFixed(2)}
              </div>
            </div>
            <Button onClick={() => setCheckoutOpen(true)} disabled={validItems.length === 0}>
              Checkout
            </Button>
          </Card>
        </>
      )}

      <CartCheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        items={validItems}
        total={total}
        onSubmit={handleCheckout}
      />
    </div>
  );
}