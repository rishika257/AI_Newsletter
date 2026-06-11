// Simple test harness for imageAgent logic (JavaScript version)
// Usage: node scripts/test-image-agent.js "title" "summary"

const accessKey = process.env.UNSPLASH_ACCESS_KEY;

const [,, title = 'AI news', summary = 'Latest developments in AI'] = process.argv;

function generateSearchQuery(title, summary) {
  const maxLen = 120;
  const cleanTitle = (title || '').replace(/\s+/g, ' ').trim();
  const cleanSummary = (summary || '').replace(/\s+/g, ' ').trim();
  const base = `${cleanTitle} ${cleanSummary}`.trim();
  if (base.length <= maxLen) return base;
  return base.slice(0, maxLen).trim();
}

async function run() {
  const fallback = {
    imageUrl: null,
    thumbnailUrl: null,
    photographer: null,
    photographerUrl: null,
    source: null,
    altText: null,
  };

  if (!accessKey) {
    console.warn('[test-image-agent] UNSPLASH_ACCESS_KEY not set; returning fallback');
    console.log(JSON.stringify(fallback, null, 2));
    return;
  }

  const query = generateSearchQuery(title, summary) || title || 'news';
  const url = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&orientation=landscape&per_page=1&content_filter=high`;

  try {
    const res = await fetch(url, {
      headers: {
        Authorization: `Client-ID ${accessKey}`,
        'Accept-Version': 'v1'
      }
    });

    if (!res.ok) {
      console.warn('[test-image-agent] Unsplash response not ok', res.status);
      console.log(JSON.stringify(fallback, null, 2));
      return;
    }

    const data = await res.json();
    const first = Array.isArray(data.results) && data.results[0];
    if (!first) {
      console.log(JSON.stringify(fallback, null, 2));
      return;
    }

    const imageUrl = (first.urls && (first.urls.full || first.urls.regular)) || null;
    const thumbnailUrl = (first.urls && (first.urls.thumb || first.urls.small)) || null;
    const photographer = first.user?.name || null;
    const photographerUrl = first.user?.links?.html || null;
    const altText = first.alt_description || first.description || `Image for ${title}`;

    const out = {
      imageUrl,
      thumbnailUrl,
      photographer,
      photographerUrl,
      source: 'unsplash',
      altText: altText || null
    };

    console.log(JSON.stringify(out, null, 2));
  } catch (err) {
    console.warn('[test-image-agent] fetch error', err?.message || err);
    console.log(JSON.stringify(fallback, null, 2));
  }
}

run();
