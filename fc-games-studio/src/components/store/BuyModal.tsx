import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Modal } from "@/components/ui/Primitives";
import { Input, Label } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import { buildUpiLink, generateUpiQrDataUrl } from "@/lib/upi";
import type { StoreListing } from "@/lib/types";

interface Props {
  open: boolean;
  onClose: () => void;
  listing: StoreListing | null;
  onSubmit: (utrReference: string) => Promise<string | null | undefined>;
}

export function BuyModal({ open, onClose, listing, onSubmit }: Props) {
  const { settings } = useSiteSettings();
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [utr, setUtr] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !listing) return;
    setSubmitted(false);
    setUtr("");
    setError(null);
    setQrDataUrl(null);

    if (settings?.store_upi_vpa) {
      const link = buildUpiLink({
        vpa: settings.store_upi_vpa,
        payeeName: settings.store_upi_payee_name || "FC Games Studio",
        amount: listing.price_inr,
        note: `FC Games Studio: ${listing.title}`,
      });
      generateUpiQrDataUrl(link).then(setQrDataUrl);
    }
  }, [open, listing, settings]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!utr.trim()) return;
    setSubmitting(true);
    const err = await onSubmit(utr.trim());
    setSubmitting(false);
    if (err) setError(err);
    else setSubmitted(true);
  }

  if (!listing) return null;

  return (
    <Modal open={open} onClose={onClose} title={`Buy "${listing.title}"`}>
      {submitted ? (
        <div className="text-center py-4">
          <CheckCircle2 size={36} className="text-status-online mx-auto mb-3" />
          <p className="text-sm font-medium mb-1">Payment reference submitted</p>
          <p className="text-xs text-text-secondary mb-4">
            The store will confirm your transfer landed and add the game to your library — you can track the
            status under My Purchases.
          </p>
          <Button size="sm" onClick={onClose}>
            Done
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-baseline justify-between">
            <span className="text-sm text-text-secondary">Amount</span>
            <span className="text-xl font-bold">₹{listing.price_inr.toFixed(2)}</span>
          </div>

          <div className="flex flex-col items-center bg-surface-elevated rounded-lg p-4">
            {qrDataUrl ? (
              <>
                <img src={qrDataUrl} alt="UPI payment QR" className="w-48 h-48 rounded-md" />
                <p className="text-xs text-text-muted mt-2">
                  Scan with any UPI app — amount and note are pre-filled
                </p>
              </>
            ) : (
              <>
                <img src="/upi-fallback-qr.jpg" alt="UPI payment QR" className="w-48 h-48 rounded-md object-cover" />
                <p className="text-xs text-text-muted mt-2 text-center max-w-[220px]">
                  Generic payment QR — enter ₹{listing.price_inr.toFixed(2)} manually as the amount when you scan
                </p>
              </>
            )}
          </div>

          <div className="flex items-start gap-2 text-xs text-text-secondary bg-accent/5 border border-accent/20 rounded-lg p-3">
            <AlertCircle size={14} className="text-accent shrink-0 mt-0.5" />
            <span>
              After paying, enter the UPI transaction reference (UTR) number from your payment app below. The
              store verifies it before the game unlocks in your library — this isn't an automatic gateway.
            </span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <Label htmlFor="utr">UPI transaction reference (UTR)</Label>
              <Input id="utr" value={utr} onChange={(e) => setUtr(e.target.value)} placeholder="e.g. 123456789012" required />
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