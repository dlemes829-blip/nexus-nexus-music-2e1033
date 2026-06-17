// NEXUS_AUDIO_POLICY_V2
// Nexus music source policy:
// 1. Apple/iTunes Search previews first (HTTPS CDN, reliable on Expo Go).
// 2. Jamendo only when quota is healthy.
// 3. Curated Archive.org Creative Commons fallback.

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  artworkUrl: string;
  previewUrl: string;
  duration: number;
  genre: string;
  tags: string[];
  lyrics?: string | null;
  source: "itunes" | "jamendo" | "archive";
}

const CURRENT_YEAR = new Date().getFullYear();
const SOURCE_TIMEOUT = 6500;
const ITUNES = "https://itunes.apple.com/search";
const JAMENDO = "https://api.jamendo.com/v3.0";
const JAMENDO_CLIENT_ID = "b6747d04";
const ARCHIVE = "https://archive.org";

function makeAbort(ms: number): AbortSignal {
  const controller = new AbortController();
  setTimeout(() => controller.abort(), ms);
  return controller.signal;
}

function forceHttps(url = ""): string {
  return url.startsWith("http://") ? url.replace(/^http:\/\//i, "https://") : url;
}

async function withDeadline<T>(promise: Promise<T>, fallback: T): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<T>(resolve => {
    timer = setTimeout(() => resolve(fallback), SOURCE_TIMEOUT);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

interface ItunesTrack {
  trackId?: number;
  trackName?: string;
  artistName?: string;
  collectionName?: string;
  artworkUrl100?: string;
  previewUrl?: string;
  trackTimeMillis?: number;
  primaryGenreName?: string;
}

interface ItunesResp {
  results?: ItunesTrack[];
}

function iArtwork(url = ""): string {
  return forceHttps(url).replace(/100x100bb\.(jpg|png)$/i, "600x600bb.$1");
}

function iToTrack(track: ItunesTrack, genre = "Charts", tags: string[] = []): Track {
  const inferredGenre = track.primaryGenreName || genre;
  return {
    id: "it:" + String(track.trackId ?? (track.artistName || "artist") + "-" + (track.trackName || "track")),
    title: track.trackName || "Untitled",
    artist: track.artistName || "Unknown artist",
    album: track.collectionName || "",
    artworkUrl: iArtwork(track.artworkUrl100),
    previewUrl: forceHttps(track.previewUrl || ""),
    duration: track.trackTimeMillis || 30000,
    genre: inferredGenre,
    tags: Array.from(new Set([...tags, inferredGenre.toLowerCase(), "apple-preview"].filter(Boolean))),
    lyrics: null,
    source: "itunes",
  };
}

async function iFetch(term: string, limit = 25, country = "BR"): Promise<ItunesTrack[]> {
  const params = new URLSearchParams({
    term,
    media: "music",
    entity: "song",
    country,
    limit: String(limit),
    explicit: "No",
  });
  try {
    const response = await fetch(ITUNES + "?" + params.toString(), { signal: makeAbort(SOURCE_TIMEOUT) });
    if (!response.ok) return [];
    const data = await response.json() as ItunesResp;
    return (data.results || []).filter(item => item.previewUrl && item.trackName && item.artistName);
  } catch {
    return [];
  }
}

async function iFetchSmart(term: string, limit = 25): Promise<ItunesTrack[]> {
  const brazil = await iFetch(term, limit, "BR");
  if (brazil.length > 0) return brazil;
  return iFetch(term, limit, "US");
}

interface JamendoTrack {
  id: string;
  name: string;
  duration: number;
  artist_name: string;
  album_name?: string;
  image?: string;
  audio?: string;
  tags?: string;
}

interface JamendoResp {
  headers?: { warnings?: string };
  results?: JamendoTrack[];
}

function jToTrack(track: JamendoTrack, genre = "Music", tags: string[] = []): Track {
  const rawAudioUrl = forceHttps(track.audio || "");
  const audioUrl = rawAudioUrl
    ? rawAudioUrl + (rawAudioUrl.includes("?") ? "&audioformat=mp31" : "?audioformat=mp31")
    : "";
  return {
    id: "jm:" + track.id,
    title: track.name,
    artist: track.artist_name,
    album: track.album_name || "",
    artworkUrl: forceHttps(track.image || ""),
    previewUrl: audioUrl,
    duration: track.duration * 1000,
    genre,
    tags: Array.from(new Set([...tags, ...(track.tags || "").split(" ")].filter(Boolean))),
    lyrics: null,
    source: "jamendo",
  };
}

async function jFetch(params: Record<string, string | number>): Promise<JamendoTrack[]> {
  const query = new URLSearchParams({
    client_id: JAMENDO_CLIENT_ID,
    format: "json",
    ...Object.fromEntries(Object.entries(params).map(([key, value]) => [key, String(value)])),
  });
  try {
    const response = await fetch(JAMENDO + "/tracks/?" + query.toString(), { signal: makeAbort(SOURCE_TIMEOUT) });
    if (!response.ok) return [];
    const data = await response.json() as JamendoResp;
    if ((data.headers?.warnings || "").toLowerCase().includes("usage limits")) return [];
    return (data.results || []).filter(item => item.audio && item.duration > 25);
  } catch {
    return [];
  }
}

interface FallbackEntry {
  id: string;
  file: string;
  title: string;
  artist: string;
  album: string;
  genre: string;
  tags: string[];
  duration: number;
}

const FALLBACK_CATALOG: FallbackEntry[] = [
  { id: "phoke035", file: "phoke35-_-01-_-kryptic_universe-_-jazzyllusions.mp3", title: "Jazzyllusions", artist: "Kryptic Universe", album: "Phoke 035", genre: "Lo-Fi", tags: ["lofi", "jazz", "chill"], duration: 321 },
  { id: "phoke035", file: "phoke35-_-04-_-kryptic_universe-_-too_fast_into_the_past.mp3", title: "Too Fast Into the Past", artist: "Kryptic Universe", album: "Phoke 035", genre: "Lo-Fi", tags: ["lofi", "jazz"], duration: 297 },
  { id: "foot149", file: "foot149_04-duis-dancing_elephant.mp3", title: "Dancing Elephant", artist: "Duis", album: "Foot 149", genre: "Electronic", tags: ["electronic", "dance"], duration: 213 },
  { id: "DWK031", file: "Aydio_-_01_-_Track.mp3", title: "Midnight Drive", artist: "Aydio", album: "DWK031", genre: "Chill", tags: ["trip-hop", "downtempo", "late-night"], duration: 378 },
  { id: "MIXG032", file: "01_Zipp_-_Pour_Quoi_Royale.mp3", title: "Pour Quoi Royale", artist: "Zipp", album: "MIXG032", genre: "Jazz", tags: ["jazz", "lounge", "swing"], duration: 201 },
  { id: "puls02", file: "01-Sasha_Ponkratov_-_Morning.mp3", title: "Morning", artist: "Sasha Ponkratov", album: "Puls 02", genre: "Jazz", tags: ["jazz", "piano", "calm"], duration: 256 },
  { id: "starfrosch-mostwanted", file: "Starfrosch-FutureTrap.mp3", title: "Future Trap", artist: "Starfrosch", album: "Most Wanted", genre: "Hip-Hop", tags: ["trap", "hip-hop"], duration: 256 },
  { id: "MIXG031", file: "02_Intoxicated_Piano_-_In_My_Dreams.mp3", title: "In My Dreams", artist: "Intoxicated Piano", album: "MIXG031", genre: "Electronic", tags: ["piano", "electronic", "dreamy"], duration: 223 },
];

let fallbackCache: Track[] | null = null;

function fallback(): Track[] {
  if (!fallbackCache) {
    fallbackCache = FALLBACK_CATALOG.map(item => ({
      id: "ia:" + item.id + ":" + item.file,
      title: item.title,
      artist: item.artist,
      album: item.album,
      artworkUrl: ARCHIVE + "/services/img/" + item.id,
      previewUrl: ARCHIVE + "/download/" + item.id + "/" + encodeURIComponent(item.file),
      duration: item.duration * 1000,
      genre: item.genre,
      tags: item.tags,
      lyrics: null,
      source: "archive" as const,
    }));
  }
  return fallbackCache;
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index--) {
    const target = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[target]] = [copy[target], copy[index]];
  }
  return copy;
}

const CACHE = new Map<string, { data: Track[]; timestamp: number }>();
const TTL = 8 * 60 * 1000;

function fromCache(key: string): Track[] | null {
  const cached = CACHE.get(key);
  if (!cached || Date.now() - cached.timestamp > TTL) {
    CACHE.delete(key);
    return null;
  }
  return cached.data;
}

function toCache(key: string, data: Track[]): void {
  CACHE.set(key, { data, timestamp: Date.now() });
}

async function withSources(
  key: string,
  itunesTerm: string,
  jamendoParams: Record<string, string | number>,
  genre: string,
  tags: string[],
  limit: number,
): Promise<Track[]> {
  const cached = fromCache(key);
  if (cached) return shuffle(cached).slice(0, limit);

  const iResult = await withDeadline(iFetchSmart(itunesTerm, Math.max(limit, 30)), [] as ItunesTrack[]);
  if (iResult.length > 0) {
    const tracks = iResult.map(item => iToTrack(item, genre, tags)).filter(track => track.previewUrl);
    toCache(key, tracks);
    return shuffle(tracks).slice(0, limit);
  }

  const jResult = await withDeadline(
    jFetch({ limit: 50, audioformat: "mp31", ...jamendoParams }),
    [] as JamendoTrack[],
  );
  if (jResult.length > 0) {
    const tracks = jResult.map(item => jToTrack(item, genre, tags)).filter(track => track.previewUrl);
    toCache(key, tracks);
    return shuffle(tracks).slice(0, limit);
  }

  return shuffle(fallback()).slice(0, limit);
}

export async function preWarmCache(): Promise<void> {
  fallback();
}

export async function fetchTrending(limit = 20): Promise<Track[]> {
  return withSources("trending", "top songs brazil pop " + CURRENT_YEAR, { order: "popularity_total", fuzzytags: "pop rock electronic hiphop" }, "Pop", ["trending", "charts"], limit);
}

export async function fetchSpotifyTop(limit = 20): Promise<Track[]> {
  return withSources("spotify_top_" + CURRENT_YEAR, "top songs global pop hits " + CURRENT_YEAR, { order: "popularity_week", fuzzytags: "pop dance hiphop electronic" }, "Charts", ["spotify-style", "top", "charts", String(CURRENT_YEAR)], limit);
}

export async function fetchForYou(limit = 20): Promise<Track[]> {
  const pools = ["acoustic chill", "electronic indie", "hiphop soul", "jazz pop", "brazil pop"];
  const pick = pools[Math.floor(Math.random() * pools.length)];
  return withSources("foryou_" + pick, pick + " music", { order: "popularity_month", fuzzytags: pick }, "Mix", ["for-you"], limit);
}

export async function fetchNewReleases(limit = 20): Promise<Track[]> {
  return withSources("new_releases_" + CURRENT_YEAR, "new music releases " + CURRENT_YEAR, { order: "releasedate_desc", limit: 40 }, "New", ["new"], limit);
}

export async function fetchViralTikTok(limit = 20): Promise<Track[]> {
  return withSources("viral_tiktok_" + CURRENT_YEAR, "viral tiktok songs pop dance " + CURRENT_YEAR, { order: "popularity_week", fuzzytags: "pop dance electronic" }, "Viral", ["viral", "tiktok", "reels", String(CURRENT_YEAR)], limit);
}

export async function fetchElectronic(limit = 20): Promise<Track[]> {
  return withSources("electronic", "electronic dance hits", { tags: "electronic", order: "popularity_total" }, "Electronic", ["electronic", "dance"], limit);
}

export async function fetchHipHop(limit = 20): Promise<Track[]> {
  return withSources("hiphop", "hip hop rap hits", { tags: "hiphop", order: "popularity_total" }, "Hip-Hop", ["hip-hop", "rap"], limit);
}

export async function fetchLoFi(limit = 20): Promise<Track[]> {
  return withSources("lofi", "lofi chillhop study beats", { fuzzytags: "lofi chillhop study jazz", order: "popularity_total" }, "Lo-Fi", ["lofi", "chill"], limit);
}

export async function fetchJazz(limit = 20): Promise<Track[]> {
  return withSources("jazz", "jazz essentials", { tags: "jazz", order: "popularity_total" }, "Jazz", ["jazz"], limit);
}

export async function fetchChill(limit = 20): Promise<Track[]> {
  return withSources("chill", "chill ambient relax acoustic", { fuzzytags: "chill ambient relax acoustic", order: "popularity_total" }, "Chill", ["chill"], limit);
}

export async function fetchRock(limit = 20): Promise<Track[]> {
  return withSources("rock", "rock hits alternative", { tags: "rock", order: "popularity_total" }, "Rock", ["rock"], limit);
}

export async function fetchAcoustic(limit = 20): Promise<Track[]> {
  return withSources("acoustic", "acoustic indie songs", { tags: "acoustic", order: "popularity_total" }, "Acoustic", ["acoustic"], limit);
}

export async function fetchAmbient(limit = 20): Promise<Track[]> {
  return withSources("ambient", "ambient relax music", { tags: "ambient", order: "popularity_total" }, "Ambient", ["ambient"], limit);
}

export async function fetchPop(limit = 20): Promise<Track[]> {
  return withSources("pop", "pop hits", { tags: "pop", order: "popularity_total" }, "Pop", ["pop"], limit);
}

export async function fetchRnb(limit = 20): Promise<Track[]> {
  return withSources("rnb", "rnb soul hits", { fuzzytags: "soul rnb funk", order: "popularity_total" }, "R&B", ["r&b", "soul"], limit);
}

export async function fetchLatin(limit = 20): Promise<Track[]> {
  return withSources("latin", "latin reggaeton pop", { fuzzytags: "latin reggaeton salsa", order: "popularity_total" }, "Latin", ["latin"], limit);
}

export async function fetchClassical(limit = 20): Promise<Track[]> {
  return withSources("classical", "classical piano essentials", { tags: "classical", order: "popularity_total" }, "Classical", ["classical"], limit);
}

const SEARCH_CACHE = new Map<string, { tracks: Track[]; timestamp: number }>();
const SEARCH_TTL = 10 * 60 * 1000;

export async function searchTracks(query: string, limit = 40): Promise<Track[]> {
  const q = query.trim().toLowerCase();
  if (!q) return fetchTrending(limit);

  const cached = SEARCH_CACHE.get(q);
  if (cached && Date.now() - cached.timestamp < SEARCH_TTL) return cached.tracks.slice(0, limit);

  const seen = new Set<string>();
  const combined: Track[] = [];

  const byItunes = await withDeadline(iFetchSmart(query, Math.max(limit, 30)), [] as ItunesTrack[]);
  for (const item of byItunes) {
    const track = iToTrack(item, "Search", ["search", q]);
    if (track.previewUrl && !seen.has(track.id)) {
      seen.add(track.id);
      combined.push(track);
    }
  }

  const [byName, byTag, byArtist] = await withDeadline(
    Promise.all([
      jFetch({ search: query, limit: 25, order: "popularity_total", audioformat: "mp31" }),
      jFetch({ fuzzytags: query, limit: 25, order: "popularity_total", audioformat: "mp31" }),
      jFetch({ artist_name: query, limit: 25, order: "popularity_total", audioformat: "mp31" }),
    ]),
    [[], [], []] as JamendoTrack[][],
  );

  for (const item of [...byArtist, ...byName, ...byTag]) {
    const track = jToTrack(item, "Search", ["search", q]);
    if (track.previewUrl && !seen.has(track.id)) {
      seen.add(track.id);
      combined.push(track);
    }
  }

  const result = combined.length > 0
    ? combined
    : fallback().filter(track =>
        track.title.toLowerCase().includes(q) ||
        track.artist.toLowerCase().includes(q) ||
        track.genre.toLowerCase().includes(q) ||
        track.tags.some(tag => tag.toLowerCase().includes(q))
      );

  const finalResult = result.length > 0 ? result : shuffle(fallback());
  SEARCH_CACHE.set(q, { tracks: finalResult, timestamp: Date.now() });
  return finalResult.slice(0, limit);
}
