import QRCode from "qrcode";

/**
 * Builds a standard UPI payment deep link. Any UPI app (Google Pay, PhonePe,
 * Paytm, etc.) understands this URI scheme and will open pre-filled with the
 * payee, amount, and a note.
 */
export function buildUpiLink(opts: { vpa: string; payeeName: string; amount: number; note: string }): string {
  const params = new URLSearchParams({
    pa: opts.vpa,
    pn: opts.payeeName,
    am: opts.amount.toFixed(2),
    cu: "INR",
    tn: opts.note,
  });
  return `upi://pay?${params.toString()}`;
}

/** Renders a UPI deep link as a QR code data URL (PNG) for display in an <img>. */
export async function generateUpiQrDataUrl(upiLink: string): Promise<string> {
  return QRCode.toDataURL(upiLink, {
    width: 280,
    margin: 1,
    color: { dark: "#0F172A", light: "#FFFFFF" },
  });
}
