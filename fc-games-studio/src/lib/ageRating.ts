import type { AgeRating } from "@/lib/types";

// Minimum age required to view a store page with this rating, and the label
// shown around the app (badges, editor dropdown, the gate itself). Mirrors
// how Steam gates "Mature Content Description" store pages behind a
// birthdate check before showing the page at all.
export const AGE_RATING_INFO: Record<AgeRating, { label: string; badge: string | null; minAge: number }> = {
  everyone: { label: "Everyone", badge: null, minAge: 0 },
  teen: { label: "Teen (13+)", badge: "13+", minAge: 13 },
  mature: { label: "Mature (17+)", badge: "M", minAge: 17 },
  adults_only: { label: "Adults Only (18+)", badge: "AO", minAge: 18 },
};

export const AGE_GATED_RATINGS: AgeRating[] = ["teen", "mature", "adults_only"];

export function requiresAgeGate(rating: AgeRating): boolean {
  return AGE_RATING_INFO[rating].minAge > 0;
}

export function calculateAge(birthDateIso: string): number {
  const birth = new Date(birthDateIso);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
}

export function isOldEnough(rating: AgeRating, birthDateIso: string): boolean {
  return calculateAge(birthDateIso) >= AGE_RATING_INFO[rating].minAge;
}

// Session/browser-level memory of listings the visitor has already cleared
// the gate for, so we don't ask again every time they navigate back to the
// same listing (Steam remembers this per-session too).
const VERIFIED_KEY = "fcgs_age_verified_listings";

export function isLocallyVerified(listingId: string): boolean {
  try {
    const raw = localStorage.getItem(VERIFIED_KEY);
    if (!raw) return false;
    const ids: string[] = JSON.parse(raw);
    return ids.includes(listingId);
  } catch {
    return false;
  }
}

export function markLocallyVerified(listingId: string): void {
  try {
    const raw = localStorage.getItem(VERIFIED_KEY);
    const ids: string[] = raw ? JSON.parse(raw) : [];
    if (!ids.includes(listingId)) ids.push(listingId);
    localStorage.setItem(VERIFIED_KEY, JSON.stringify(ids));
  } catch {
    // localStorage unavailable — the gate will just re-appear next visit.
  }
}