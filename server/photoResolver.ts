import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CACHE_FILE = path.resolve(__dirname, '../data/photo_cache.json');
const UA = 'UniVerseEducationExplorer/1.0 (https://universe-edu.local; support@universe-edu.local)';
const HIT_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const MISS_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_CACHE_ENTRIES = 15000;
const MAX_CONCURRENT = 2;
const MIN_SPACING_MS = 180;
const FETCH_TIMEOUT_MS = 4500;

export interface PhotoResolveResult {
  imageUrl: string | null;
  source: 'wikimedia' | 'official-site' | 'fallback';
  cached: boolean;
}

interface CacheEntry {
  url: string | null;
  source: 'wikimedia' | 'official-site' | 'fallback';
  ts: number;
}

const MEMORY_CACHE = new Map<string, CacheEntry>();
const IN_FLIGHT = new Map<string, Promise<PhotoResolveResult>>();
let cacheLoaded = false;
let saveTimer: ReturnType<typeof setTimeout> | null = null;
let wikimediaCooldownUntil = 0;

// Simple bounded concurrency + pacing queue
let activeWorkers = 0;
let lastExternalCallAt = 0;
const pendingQueue: Array<() => void> = [];

function loadCacheOnce() {
  if (cacheLoaded) return;
  cacheLoaded = true;
  try {
    if (fs.existsSync(CACHE_FILE)) {
      const raw = fs.readFileSync(CACHE_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Record<string, CacheEntry>;
      if (parsed && typeof parsed === 'object') {
        const now = Date.now();
        for (const [key, entry] of Object.entries(parsed)) {
          if (!entry || typeof entry.ts !== 'number') continue;
          const ttl = entry.url ? HIT_TTL_MS : MISS_TTL_MS;
          if (now - entry.ts < ttl) {
            MEMORY_CACHE.set(key, entry);
          }
        }
      }
    }
  } catch {
    // Ignore malformed cache file and rebuild cleanly
  }
}

function scheduleCachePersist() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    try {
      if (MEMORY_CACHE.size > MAX_CACHE_ENTRIES) {
        const excess = MEMORY_CACHE.size - MAX_CACHE_ENTRIES;
        const iter = MEMORY_CACHE.keys();
        for (let i = 0; i < excess; i++) {
          const k = iter.next().value;
          if (k !== undefined) MEMORY_CACHE.delete(k);
        }
      }
      const obj: Record<string, CacheEntry> = {};
      for (const [k, v] of MEMORY_CACHE.entries()) {
        obj[k] = v;
      }
      fs.writeFileSync(CACHE_FILE, JSON.stringify(obj), 'utf8');
    } catch {
      // Non-fatal if filesystem is read-only
    }
  }, 2500);
}

async function withConcurrencySlot<T>(task: () => Promise<T>): Promise<T> {
  if (activeWorkers >= MAX_CONCURRENT) {
    await new Promise<void>((resolve) => {
      pendingQueue.push(resolve);
    });
  }
  activeWorkers++;
  try {
    const now = Date.now();
    const waitMs = Math.max(0, lastExternalCallAt + MIN_SPACING_MS - now);
    if (waitMs > 0) {
      await new Promise((res) => setTimeout(res, waitMs));
    }
    lastExternalCallAt = Date.now();
    return await task();
  } finally {
    activeWorkers--;
    const next = pendingQueue.shift();
    if (next) next();
  }
}

async function fetchWithTimeout(url: string, headers: Record<string, string>): Promise<Response> {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, { signal: ac.signal, headers });
  } finally {
    clearTimeout(timer);
  }
}

function fold(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

const GENERIC_UNI_WORDS = new Set([
  'university',
  'universities',
  'college',
  'institute',
  'school',
  'academy',
  'polytechnic',
  'state',
  'national',
  'international',
  'tecnologico',
  'universidad',
  'universidade',
  'universitat',
  'universitaet',
  'universite',
  'universita',
  'hochschule',
  'of',
  'the',
  'and',
  'for',
  'in',
  'at',
  'on',
  'de',
  'la',
  'del',
  'des',
  'du',
  'da',
  'do',
  'das',
  'dos',
  'di',
  'fur',
  'und',
  'van',
  'het',
]);

function isRelevantWikipediaTitle(uniName: string, pageTitle: string): boolean {
  const foldedUni = fold(uniName).replace(/\([^)]*\)/g, ' ');
  const foldedTitle = fold(pageTitle);

  if (foldedTitle.includes(foldedUni) || foldedUni.includes(foldedTitle)) {
    return true;
  }

  const uniTokens = foldedUni
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3 && !GENERIC_UNI_WORDS.has(w));
  const titleWords = new Set(foldedTitle.split(/[^a-z0-9]+/).filter(Boolean));

  if (uniTokens.length === 0) {
    return /(university|college|institute|school|polytechnic|universidad|universite|universitat)/i.test(
      foldedTitle
    );
  }

  let matchedDistinctive = 0;
  for (const tok of uniTokens) {
    if (titleWords.has(tok) || foldedTitle.includes(tok)) {
      matchedDistinctive++;
    }
  }

  const hasAcademicCue =
    /(university|college|institute|school|academy|polytechnic|seminary|conservatory|universidad|universidade|universitat|universite|universita|hochschule|ecole|faculdade)/i.test(
      foldedTitle
    );

  if (uniTokens.length === 1) {
    return matchedDistinctive === 1 && hasAcademicCue;
  }
  return matchedDistinctive >= Math.min(2, uniTokens.length) || (matchedDistinctive >= 1 && hasAcademicCue);
}

const EXCLUDE_FILE_RE =
  /(logo|seal|coat|arms|wappen|blason|escudo|emblem|crest|flag|map|locator|location|wordmark|insignia|signature|autograph|commons-logo|wiki|ambox|edit|portal|icon|symbol|diagram|chart|graph|floorplan|portrait|headshot|medal|trophy|jersey|uniform|plaque|\.svg$)/i;

const BOOST_CAMPUS_RE =
  /(campus|building|hall|library|tower|quad|dome|aerial|courtyard|gate|facade|main|entrance|college|university|institute|center|centre|panorama|view|chapel|auditorium|theater|observatory|laboratory|faculty|gebaude|magistrale|humboldtbau)/i;

const OLD_ARCHIVE_RE = /\b(18\d\d|19[0-4]\d|quintet|graduation_class|commencement_19)\b/i;

function scoreImageCandidate(title: string, width: number, height: number): number {
  let score = Math.min(width, 2000) / 200;
  if (BOOST_CAMPUS_RE.test(title)) score += 35;
  if (/\.jpe?g$/i.test(title)) score += 10;
  if (OLD_ARCHIVE_RE.test(title)) score -= 28;
  const aspect = width / Math.max(1, height);
  if (aspect >= 1.25 && aspect <= 2.1) score += 8;
  return score;
}

async function resolveFromWikipedia(uniName: string): Promise<string | null> {
  if (Date.now() < wikimediaCooldownUntil) return null;

  const cleanName = uniName.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
  const u1 = `https://en.wikipedia.org/w/api.php?action=query&format=json&generator=search&gsrsearch=${encodeURIComponent(
    cleanName
  )}&gsrlimit=3&prop=pageimages|images&piprop=thumbnail&pithumbsize=900&imlimit=25`;

  const r1 = await fetchWithTimeout(u1, { 'User-Agent': UA });
  if (r1.status === 429) {
    wikimediaCooldownUntil = Date.now() + 30000;
    return null;
  }
  const text1 = await r1.text();
  if (!r1.ok || !text1.startsWith('{')) {
    if (text1.toLowerCase().includes('too many requests')) {
      wikimediaCooldownUntil = Date.now() + 30000;
    }
    return null;
  }

  const d1 = JSON.parse(text1) as {
    query?: {
      pages?: Record<
        string,
        {
          index?: number;
          title?: string;
          thumbnail?: { source?: string; width?: number; height?: number };
          images?: Array<{ title: string }>;
        }
      >;
    };
  };

  const pages = Object.values(d1?.query?.pages || {}).sort(
    (a, b) => (a.index ?? 99) - (b.index ?? 99)
  );

  const matchedPage = pages.find((p) => p.title && isRelevantWikipediaTitle(uniName, p.title));
  if (!matchedPage) return null;

  const thumb = matchedPage.thumbnail?.source;
  const tw = matchedPage.thumbnail?.width ?? 0;
  const th = matchedPage.thumbnail?.height ?? 0;
  if (
    thumb &&
    !EXCLUDE_FILE_RE.test(thumb) &&
    tw >= 500 &&
    tw >= th * 0.95 &&
    !OLD_ARCHIVE_RE.test(thumb)
  ) {
    return thumb;
  }

  const candidates = (matchedPage.images || [])
    .map((img) => img.title)
    .filter((t) => /\.(jpe?g|png|webp)$/i.test(t) && !EXCLUDE_FILE_RE.test(t))
    .slice(0, 15);

  if (candidates.length === 0) return null;

  const u2 = `https://en.wikipedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|mime|dimensions&iiurlwidth=900&titles=${encodeURIComponent(
    candidates.join('|')
  )}`;
  const r2 = await fetchWithTimeout(u2, { 'User-Agent': UA });
  if (r2.status === 429) {
    wikimediaCooldownUntil = Date.now() + 30000;
    return null;
  }
  const text2 = await r2.text();
  if (!r2.ok || !text2.startsWith('{')) return null;

  const d2 = JSON.parse(text2) as {
    query?: {
      pages?: Record<
        string,
        {
          title?: string;
          imageinfo?: Array<{
            url?: string;
            thumburl?: string;
            mime?: string;
            width?: number;
            height?: number;
          }>;
        }
      >;
    };
  };

  const ranked = Object.values(d2?.query?.pages || {})
    .map((p) => ({ title: p.title || '', ii: p.imageinfo?.[0] }))
    .filter((item) => {
      const ii = item.ii;
      if (!ii) return false;
      const mime = ii.mime || '';
      const w = ii.width || 0;
      const h = ii.height || 0;
      return (
        (mime === 'image/jpeg' || mime === 'image/png' || mime === 'image/webp') &&
        w >= 500 &&
        w >= h * 0.95
      );
    })
    .sort(
      (a, b) =>
        scoreImageCandidate(b.title, b.ii!.width || 0, b.ii!.height || 0) -
        scoreImageCandidate(a.title, a.ii!.width || 0, a.ii!.height || 0)
    );

  const best = ranked[0]?.ii;
  return best ? best.thumburl || best.url || null : null;
}

async function resolveFromCommonsExact(uniName: string): Promise<string | null> {
  if (Date.now() < wikimediaCooldownUntil) return null;
  const cleanName = uniName.replace(/\([^)]*\)/g, ' ').replace(/["']/g, '').replace(/\s+/g, ' ').trim();
  if (cleanName.length < 5) return null;

  const url = `https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=8&prop=imageinfo&iiprop=url|mime|dimensions&iiurlwidth=900&gsrsearch=${encodeURIComponent(
    `"${cleanName}"`
  )}`;

  const res = await fetchWithTimeout(url, { 'User-Agent': UA });
  if (res.status === 429) {
    wikimediaCooldownUntil = Date.now() + 30000;
    return null;
  }
  const text = await res.text();
  if (!res.ok || !text.startsWith('{')) return null;

  const data = JSON.parse(text) as {
    query?: {
      pages?: Record<
        string,
        {
          title?: string;
          imageinfo?: Array<{
            url?: string;
            thumburl?: string;
            mime?: string;
            width?: number;
            height?: number;
          }>;
        }
      >;
    };
  };

  const ranked = Object.values(data?.query?.pages || {})
    .map((p) => ({ title: p.title || '', ii: p.imageinfo?.[0] }))
    .filter((item) => {
      if (EXCLUDE_FILE_RE.test(item.title)) return false;
      const ii = item.ii;
      if (!ii) return false;
      const mime = ii.mime || '';
      const w = ii.width || 0;
      const h = ii.height || 0;
      return (
        (mime === 'image/jpeg' || mime === 'image/png' || mime === 'image/webp') &&
        w >= 550 &&
        w >= h * 0.95
      );
    })
    .sort(
      (a, b) =>
        scoreImageCandidate(b.title, b.ii!.width || 0, b.ii!.height || 0) -
        scoreImageCandidate(a.title, a.ii!.width || 0, a.ii!.height || 0)
    );

  const best = ranked[0]?.ii;
  return best ? best.thumburl || best.url || null : null;
}

async function resolveFromOfficialOgImage(websiteUrl?: string): Promise<string | null> {
  if (!websiteUrl) return null;
  try {
    const parsed = new URL(websiteUrl);
    if (
      (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') ||
      parsed.hostname.includes('google.com')
    ) {
      return null;
    }

    const res = await fetchWithTimeout(parsed.toString(), {
      'User-Agent': 'Mozilla/5.0 (compatible; UniVerseBot/1.0)',
      Accept: 'text/html',
    });
    if (!res.ok) return null;
    const ctype = res.headers.get('content-type') || '';
    if (!ctype.includes('text/html')) return null;

    const html = (await res.text()).slice(0, 65000);
    const match =
      html.match(
        /<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image)["'][^>]+content=["']([^"']+)["']/i
      ) ||
      html.match(
        /<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["'](?:og:image|twitter:image)["']/i
      );

    if (!match?.[1]) return null;
    const candidate = new URL(match[1].trim(), res.url).toString();
    if (
      !/^https?:\/\//i.test(candidate) ||
      /(logo|icon|favicon|wordmark|social-media|brand|avatar|placeholder|\.svg(\?|$))/i.test(
        candidate
      )
    ) {
      return null;
    }
    return candidate;
  } catch {
    return null;
  }
}

export async function resolveRealUniversityPhoto(params: {
  id: string;
  name: string;
  country?: string;
  websiteUrl?: string;
}): Promise<PhotoResolveResult> {
  loadCacheOnce();
  const key = params.id.trim() || fold(params.name).trim();
  const now = Date.now();

  const existing = MEMORY_CACHE.get(key);
  if (existing) {
    const ttl = existing.url ? HIT_TTL_MS : MISS_TTL_MS;
    if (now - existing.ts < ttl) {
      return {
        imageUrl: existing.url,
        source: existing.source,
        cached: true,
      };
    }
  }

  const running = IN_FLIGHT.get(key);
  if (running) return running;

  const taskPromise = (async (): Promise<PhotoResolveResult> => {
    try {
      const resolved = await withConcurrencySlot(async () => {
        try {
          const wikiUrl = await resolveFromWikipedia(params.name);
          if (wikiUrl) {
            return { url: wikiUrl, source: 'wikimedia' as const };
          }
        } catch {
          // continue to next source
        }

        try {
          const commonsUrl = await resolveFromCommonsExact(params.name);
          if (commonsUrl) {
            return { url: commonsUrl, source: 'wikimedia' as const };
          }
        } catch {
          // continue to next source
        }

        try {
          const ogUrl = await resolveFromOfficialOgImage(params.websiteUrl);
          if (ogUrl) {
            return { url: ogUrl, source: 'official-site' as const };
          }
        } catch {
          // fallback
        }

        return { url: null, source: 'fallback' as const };
      });

      MEMORY_CACHE.set(key, {
        url: resolved.url,
        source: resolved.source,
        ts: Date.now(),
      });
      scheduleCachePersist();

      return {
        imageUrl: resolved.url,
        source: resolved.source,
        cached: false,
      };
    } finally {
      IN_FLIGHT.delete(key);
    }
  })();

  IN_FLIGHT.set(key, taskPromise);
  return taskPromise;
}
