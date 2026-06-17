// youtubeApi.ts — find YouTube video IDs via public Invidious instances
// No API key required. Falls back gracefully when all instances fail.

const INSTANCES = [
  "https://iv.melmac.space",
  "https://invidious.privacyredirect.com",
  "https://invidious.incogniweb.net",
  "https://invidious.nerdvpn.de",
  "https://yt.artemislena.eu",
];

export interface YouTubeResult {
  videoId:  string;
  title:    string;
  channel:  string;
  thumbUrl: string;
}

function abort(ms: number): AbortSignal {
  const c = new AbortController();
  setTimeout(() => c.abort(), ms);
  return c.signal;
}

// Cache so we don't hammer the API repeatedly
const cache = new Map<string, YouTubeResult | null>();

export async function findVideoClip(artist: string, title: string): Promise<YouTubeResult | null> {
  const q = `${artist} ${title} official video clip`;
  const key = q.toLowerCase().slice(0, 80);

  if (cache.has(key)) return cache.get(key) ?? null;

  // Try each Invidious instance
  for (const base of INSTANCES) {
    try {
      const url = `${base}/api/v1/search?q=${encodeURIComponent(q)}&type=video&fields=videoId,title,author,videoThumbnails&pretty=0`;
      const res = await fetch(url, { signal: abort(6_000) });
      if (!res.ok) continue;
      const data = await res.json() as Array<{
        videoId: string;
        title: string;
        author: string;
        videoThumbnails?: Array<{ url: string; quality: string }>;
      }>;
      if (!Array.isArray(data) || data.length === 0) continue;

      const first = data[0];
      const thumb = first.videoThumbnails?.find(t => t.quality === "medium")?.url
        ?? first.videoThumbnails?.[0]?.url ?? "";

      const result: YouTubeResult = {
        videoId:  first.videoId,
        title:    first.title,
        channel:  first.author,
        thumbUrl: thumb.startsWith("//") ? `https:${thumb}` : thumb,
      };
      cache.set(key, result);
      return result;
    } catch {}
  }

  cache.set(key, null);
  return null;
}

export function youtubeEmbedUrl(videoId: string): string {
  return `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0&modestbranding=1`;
}

export function youtubeShareUrl(videoId: string): string {
  return `https://youtu.be/${videoId}`;
}
