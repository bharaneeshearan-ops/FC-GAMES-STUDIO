import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Modal } from "@/components/ui/Primitives";
import { Input, Label } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import { buildUpiLink, generateUpiQrDataUrl } from "@/lib/upi";
import type { CartItem } from "@/lib/types";

interface Props {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  total: number;
  onSubmit: (utrReference: string) => Promise<string | null | undefined>;
}

export function CartCheckoutModal({ open, onClose, items, total, onSubmit }: Props) {
  const { settings } = useSiteSettings();
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [utr, setUtr] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setSubmitted(false);
    setUtr("");
    setError(null);
    setQrDataUrl(null);

    if (settings?.store_upi_vpa) {
      const link = buildUpiLink({
        vpa: settings.store_upi_vpa,
        payeeName: settings.store_upi_payee_name || "FC Games Studio",
        amount: total,
        note: `FC Games Studio: ${items.length} game${items.length === 1 ? "" : "s"}`,
      });
      generateUpiQrDataUrl(link).then(setQrDataUrl);
    }
  }, [open, items, total, settings]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!utr.trim()) return;
    setSubmitting(true);
    const err = await onSubmit(utr.trim());
    setSubmitting(false);
    if (err) setError(err);
    else setSubmitted(true);
  }

  return (
    <Modal open={open} onClose={onClose} title="Checkout">
      {submitted ? (
        <div className="text-center py-4">
          <CheckCircle2 size={36} className="text-status-online mx-auto mb-3" />
          <p className="text-sm font-medium mb-1">Payment reference submitted</p>
          <p className="text-xs text-text-secondary mb-4">
            The store will confirm your transfer landed and add every game in this order to your library — you
            can track the status under My Purchases.
          </p>
          <Button size="sm" onClick={onClose}>
            Done
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
            {items.map((item) => (
              <div key={item.id} className="flex items-center justify-between text-sm">
                <span className="text-text-secondary truncate pr-2">{item.listing?.title ?? "Game"}</span>
                <span className="shrink-0">₹{(item.listing?.price_inr ?? 0).toFixed(2)}</span>
              </div>
            ))}
          </div>

          <div className="flex items-baseline justify-between border-t border-border pt-3">
            <span className="text-sm text-text-secondary">Total ({items.length} item{items.length === 1 ? "" : "s"})</span>
            <span className="text-xl font-bold">₹{total.toFixed(2)}</span>
          </div>

          <div className="flex flex-col items-center bg-surface-elevated rounded-lg p-4">
            {qrDataUrl ? (
              <>
                <img src={qrDataUrl} alt="UPI payment QR" className="w-48 h-48 rounded-md" />
                <p className="text-xs text-text-muted mt-2">Scan with any UPI app — amount and note are pre-filled</p>
              </>
            ) : (
              <>
                <img src="/upi-fallback-qr.jpg" alt="UPI payment QR" className="w-48 h-48 rounded-md object-cover" />
                <p className="text-xs text-text-muted mt-2 text-center max-w-[220px]">
                  Generic payment QR — enter ₹{total.toFixed(2)} manually as the amount when you scan
                </p>
              </>
            )}
          </div>

          <div className="flex items-start gap-2 text-xs text-text-secondary bg-accent/5 border border-accent/20 rounded-lg p-3">
            <AlertCircle size={14} className="text-accent shrink-0 mt-0.5" />
            <span>
              Pay the total above in a single transfer, then enter that one UPI transaction reference (UTR) below.
              It covers every item in this order — the store verifies it before any game unlocks.
            </span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <Label htmlFor="cartUtr">UPI transaction reference (UTR)</Label>
              <Input id="cartUtr" value={utr} onChange={(e) => setUtr(e.target.value)} placeholder="e.g. 123456789012" required />
            </div>
            {error && <p className="text-sm text-status-dnd">{error}</p>}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? "Submitting..." : "I've paid — submit reference"}
              </Button>
            </div>
          </form>
        </div>
      )}
    </Modal>
  );
}