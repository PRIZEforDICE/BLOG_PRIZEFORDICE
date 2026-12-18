import type {
  ArticleTranslationFields,
  EditorialEntry,
} from '../data/candycloverData';

export type TranslationLang = 'th' | 'en' | 'zh' | 'ja' | 'ko';

const CACHE_STORAGE_KEY = 'pfd_auto_translations_v1';
const MAX_CACHED_ENTRIES = 60;

interface CachedArticleRecord {
  sig: string;
  updatedAt: number;
  langs: Partial<Record<TranslationLang, ArticleTranslationFields>>;
}

type TranslationCacheMap = Record<string, CachedArticleRecord>;

const inFlightRequests = new Map<string, Promise<Partial<Record<TranslationLang, ArticleTranslationFields>>>>();
const subscribers = new Set<() => void>();

let memoryCache: TranslationCacheMap | null = null;

function notifySubscribers(): void {
  subscribers.forEach((listener) => {
    try {
      listener();
    } catch {
      // Ignore subscriber error
    }
  });
}

export function subscribeAutoTranslations(listener: () => void): () => void {
  subscribers.add(listener);
  return () => {
    subscribers.delete(listener);
  };
}

function getBackendBaseUrl(): string {
  const configured =
    typeof import.meta !== 'undefined'
      ? (import.meta.env?.VITE_BACKEND_URL as string | undefined) || ''
      : '';
  return configured.trim().replace(/\/+$/, '');
}

/**
 * Deterministic lightweight hash of an article's source text so edits automatically
 * invalidate stale client-cached translations.
 */
export function computeArticleSourceSignature(entry: Pick<EditorialEntry, 'title' | 'leadHeading' | 'excerpt' | 'body'>): string {
  const raw = [
    entry.title || '',
    entry.leadHeading || '',
    entry.excerpt || '',
    ...(Array.isArray(entry.body) ? entry.body : []),
  ].join('\n');

  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < raw.length; i++) {
    const c = raw.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(36)}-${(h2 >>> 0).toString(36)}`;
}

function loadCache(): TranslationCacheMap {
  if (memoryCache) return memoryCache;
  if (typeof window === 'undefined') {
    memoryCache = {};
    return memoryCache;
  }
  try {
    const raw = window.localStorage.getItem(CACHE_STORAGE_KEY);
    if (!raw) {
      memoryCache = {};
      return memoryCache;
    }
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      memoryCache = parsed as TranslationCacheMap;
      return memoryCache;
    }
  } catch {
    // Ignore storage parse failure
  }
  memoryCache = {};
  return memoryCache;
}

function persistCache(cache: TranslationCacheMap): void {
  const entries = Object.entries(cache);
  if (entries.length > MAX_CACHED_ENTRIES) {
    entries.sort((a, b) => (b[1]?.updatedAt || 0) - (a[1]?.updatedAt || 0));
    const trimmed = Object.fromEntries(entries.slice(0, MAX_CACHED_ENTRIES));
    memoryCache = trimmed;
  } else {
    memoryCache = cache;
  }

  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(memoryCache));
  } catch {
    // Ignore quota / private mode error
  }
}

export function getCachedArticleTranslation(
  entry: Pick<EditorialEntry, 'id' | 'title' | 'leadHeading' | 'excerpt' | 'body'>,
  lang: TranslationLang
): ArticleTranslationFields | null {
  const cache = loadCache();
  const rec = cache[entry.id];
  if (!rec) return null;
  const sig = computeArticleSourceSignature(entry);
  if (rec.sig !== sig) return null;
  return rec.langs?.[lang] ?? null;
}

function saveToCache(
  entry: Pick<EditorialEntry, 'id' | 'title' | 'leadHeading' | 'excerpt' | 'body'>,
  translations: Partial<Record<TranslationLang, ArticleTranslationFields>>
): void {
  const cache = { ...loadCache() };
  const sig = computeArticleSourceSignature(entry);
  const existing = cache[entry.id];
  const mergedLangs: Partial<Record<TranslationLang, ArticleTranslationFields>> =
    existing && existing.sig === sig ? { ...existing.langs } : {};

  for (const [langKey, val] of Object.entries(translations)) {
    if (!val) continue;
    const prev = mergedLangs[langKey as TranslationLang] || {};
    mergedLangs[langKey as TranslationLang] = {
      title: val.title || prev.title,
      leadHeading: val.leadHeading || prev.leadHeading,
      excerpt: val.excerpt || prev.excerpt,
      body: val.body && val.body.length > 0 ? val.body : prev.body,
    };
  }

  cache[entry.id] = {
    sig,
    updatedAt: Date.now(),
    langs: mergedLangs,
  };
  persistCache(cache);
  notifySubscribers();
}

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    if (res.status === 404 || res.status === 200) {
      throw new Error(
        'ไม่พบ API แปลภาษา (/backend/translate) บนเซิร์ฟเวอร์ — ต้องรันแอปผ่าน Node server (npm start) และตั้งค่า GEMINI_API_KEY'
      );
    }
    throw new Error(`เซิร์ฟเวอร์ตอบกลับผิดรูปแบบ (HTTP ${res.status})`);
  }

  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data?.error || `แปลบทความไม่สำเร็จ (HTTP ${res.status})`);
  }
  return data;
}

export async function autoTranslateArticle(
  entry: Pick<EditorialEntry, 'id' | 'title' | 'leadHeading' | 'excerpt' | 'body'>,
  targetLangs: TranslationLang[],
  options?: { bypassCache?: boolean }
): Promise<Partial<Record<TranslationLang, ArticleTranslationFields>>> {
  const cleanTargets = Array.from(new Set(targetLangs));
  if (cleanTargets.length === 0) return {};

  const sig = computeArticleSourceSignature(entry);
  const result: Partial<Record<TranslationLang, ArticleTranslationFields>> = {};
  const missingLangs: TranslationLang[] = [];

  if (!options?.bypassCache) {
    for (const lang of cleanTargets) {
      const cached = getCachedArticleTranslation(entry, lang);
      if (cached && cached.title && cached.body && cached.body.length > 0) {
        result[lang] = cached;
      } else {
        missingLangs.push(lang);
      }
    }
  } else {
    missingLangs.push(...cleanTargets);
  }

  if (missingLangs.length === 0) {
    return result;
  }

  const dedupeKey = `${entry.id}:${sig}:${[...missingLangs].sort().join(',')}`;
  const existingFlight = inFlightRequests.get(dedupeKey);
  if (existingFlight) {
    const awaited = await existingFlight;
    return { ...result, ...awaited };
  }

  const promise = (async () => {
    const url = `${getBackendBaseUrl()}/backend/translate`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: entry.title,
        leadHeading: entry.leadHeading || '',
        excerpt: entry.excerpt || '',
        body: Array.isArray(entry.body) ? entry.body : [],
        targetLangs: missingLangs,
      }),
    });

    const data = await parseJsonResponse<{
      translations?: Partial<Record<TranslationLang, ArticleTranslationFields>>;
    }>(res);
    const translations = data.translations || {};
    saveToCache(entry, translations);
    return translations;
  })();

  inFlightRequests.set(dedupeKey, promise);
  try {
    const fresh = await promise;
    return { ...result, ...fresh };
  } finally {
    inFlightRequests.delete(dedupeKey);
  }
}

const summaryInFlight = new Map<string, Promise<void>>();

export async function autoTranslateArticleSummaries(
  entries: EditorialEntry[],
  targetLang: TranslationLang
): Promise<void> {
  if (targetLang === 'th' || entries.length === 0) return;

  const missing = entries
    .filter((entry) => {
      if (entry.translations?.[targetLang]?.title) return false;
      const cached = getCachedArticleTranslation(entry, targetLang);
      return !cached?.title;
    })
    .slice(0, 12);

  if (missing.length === 0) return;

  const flightKey = `${targetLang}:${missing
    .map((m) => `${m.id}:${computeArticleSourceSignature(m)}`)
    .join('|')}`;
  if (summaryInFlight.has(flightKey)) {
    return summaryInFlight.get(flightKey);
  }

  const promise = (async () => {
    try {
      const url = `${getBackendBaseUrl()}/backend/translate-batch`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetLang,
          items: missing.map((m) => ({
            id: m.id,
            title: m.title,
            leadHeading: m.leadHeading || '',
            excerpt: m.excerpt || '',
          })),
        }),
      });
      const data = await parseJsonResponse<{
        translations?: Record<
          string,
          { title?: string; leadHeading?: string; excerpt?: string }
        >;
      }>(res);
      const map = data.translations || {};
      for (const entry of missing) {
        const loc = map[entry.id];
        if (!loc?.title) continue;
        saveToCache(entry, {
          [targetLang]: {
            title: loc.title,
            leadHeading: loc.leadHeading,
            excerpt: loc.excerpt,
          },
        });
      }
    } catch {
      // Quietly fall back to source summaries on card grids if offline/unconfigured
    }
  })();

  summaryInFlight.set(flightKey, promise);
  try {
    await promise;
  } finally {
    summaryInFlight.delete(flightKey);
  }
}
