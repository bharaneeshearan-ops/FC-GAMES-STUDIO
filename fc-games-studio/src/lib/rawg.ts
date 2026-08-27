const RAWG_KEY = import.meta.env.VITE_RAWG_API_KEY as string | undefined;

export interface RawgMetadata {
  cover_url?: string;
  genre?: string;
}

/**
 * Optional convenience lookup against the RAWG Video Games Database API.
 * Silently returns null if no API key is configured or the request fails —
 * this feature is optional per the PRD (5.2 / Phase 2).
 */
export async function fetchRawgMetadata(gameName: string): Promise<RawgMetadata | null> {
  if (!RAWG_KEY) return null;
  try {
    const res = await fetch(
      `https://api.rawg.io/api/games?key=${RAWG_KEY}&search=${encodeURIComponent(gameName)}&page_size=1`
    );
    if (!res.ok) return null;
    const data = await res.json();
    const result = data?.results?.[0];
    if (!result) return null;
    return {
      cover_url: result.background_image ?? undefined,
      genre: result.genres?.[0]?.name ?? undefined,
    };
  } catch {
    return null;
  }
}
