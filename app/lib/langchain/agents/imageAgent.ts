import { ImageResult } from "./types";

/**
 * Generate an optimized search query from title + summary.
 */
function generateSearchQuery(title: string, summary: string): string {
  const maxLen = 120;
  const cleanTitle = (title || "").replace(/_/g, " ").replace(/\s+/g, " ").trim();
  const cleanSummary = (summary || "").replace(/\s+/g, " ").trim();
  const queryParts = [cleanTitle];
  if (cleanSummary.length > 0) {
    queryParts.push(cleanSummary.slice(0, 80));
  }
  const base = queryParts.join(" ").trim();
  if (!base) return "news";
  return base.length <= maxLen ? base : base.slice(0, maxLen).trim();
}

/**
 * Fetch the most relevant image from Unsplash for a given article.
 * Returns a null-safe ImageResult (fields can be null) to avoid crashes.
 */
export async function imageAgent(
  title: string,
  summary: string,
  excludedUrls: Set<string> = new Set()
): Promise<ImageResult> {
  const accessKey = process.env.UNSPLASH_ACCESS_KEY;

  const fallback: ImageResult = {
    imageUrl: null,
    thumbnailUrl: null,
    photographer: null,
    photographerUrl: null,
    source: null,
    altText: null,
  };

  if (!accessKey) {
    console.warn("[imageAgent] UNSPLASH_ACCESS_KEY not set");
    return fallback;
  }

  const query = generateSearchQuery(title, summary) || title || "news";
  const url = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(
    query
  )}&orientation=landscape&per_page=4&content_filter=high`;

  try {
    const res = await fetch(url, {
      headers: {
        Authorization: `Client-ID ${accessKey}`,
        "Accept-Version": "v1",
      },
      // keep cache settings default; Next.js runtime may manage caching
    });

    if (!res.ok) {
      console.warn("[imageAgent] Unsplash response not ok", res.status);
      return fallback;
    }

    const data = await res.json();
    const results = Array.isArray(data.results) ? data.results : [];

    if (results.length === 0) return fallback;

    // Helper to normalize URLs (strip query params) for stable dedupe comparisons
    const normalize = (u: string | null | undefined) => {
      if (!u) return null;
      try {
        const idx = u.indexOf("?");
        return idx === -1 ? u : u.slice(0, idx);
      } catch {
        return u;
      }
    };

    // Try to find a candidate that isn't in excludedUrls (normalized)
    let selected = results.find((item) => {
      const candidateUrl = item.urls?.regular || item.urls?.full || null;
      const norm = normalize(candidateUrl);
      return candidateUrl && !(norm && excludedUrls.has(norm));
    });

    // If none unique found, pick the first result (fallback to allow images)
    let usedFallback = false;
    if (!selected) {
      selected = results[0];
      usedFallback = true;
    }

    const imageUrl = selected.urls?.full || selected.urls?.regular || null;
    const thumbnailUrl = selected.urls?.thumb || selected.urls?.small || null;
    const photographer = selected.user?.name || null;
    const photographerUrl = selected.user?.links?.html || null;
    const altText = selected.alt_description || selected.description || `Image for ${title}`;

    // Ensure we never return a null imageUrl — if missing, use a safe public placeholder
    const safeFallback = process.env.IMAGE_FALLBACK ||
      "https://images.unsplash.com/photo-1496307042754-b4aa456c4a2d?auto=format&fit=crop&w=1200&q=80";

    const finalImageUrl = imageUrl || safeFallback;

    if (!imageUrl) {
      console.warn(`[imageAgent] no imageUrl from Unsplash for query="${query}" — using placeholder`);
    }

    const out: ImageResult = {
      imageUrl: finalImageUrl,
      thumbnailUrl: thumbnailUrl || finalImageUrl,
      photographer,
      photographerUrl,
      source: imageUrl ? "unsplash" : "placeholder",
      altText: altText || null,
    };

    console.log(
      `[imageAgent] query="${query}" selected="${normalize(finalImageUrl)}" fallback=${usedFallback}`
    );

    return out;
  } catch (err: any) {
    console.warn("[imageAgent] fetch error", err?.message || err);
    return fallback;
  }
}
