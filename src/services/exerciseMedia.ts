import { ExerciseDefinition, ExerciseMediaResult } from '../types';
import { getCustomMediaRecord, loadMediaCache, saveMediaCache } from './storage';

const EXERCISEDB_ENDPOINT = 'https://oss.exercisedb.dev/api/v1/exercises';
const GITHUB_DB_JSON = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json';
const GITHUB_IMG_BASE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/';

interface ExerciseDbApiItem {
  name?: string;
  gifUrl?: string;
}

interface GithubExerciseItem {
  id?: string;
  name?: string;
  images?: string[];
}

let githubDbPromise: Promise<GithubExerciseItem[]> | null = null;
const memoryCache = new Map<string, ExerciseMediaResult>();
const customObjectUrlMap = new Map<string, string>();

async function loadGithubExercises(): Promise<GithubExerciseItem[]> {
  if (githubDbPromise) return githubDbPromise;
  githubDbPromise = fetch(GITHUB_DB_JSON)
    .then((res) => (res.ok ? res.json() : []))
    .then((data) => (Array.isArray(data) ? data : []))
    .catch(() => {
      githubDbPromise = null;
      return [];
    });
  return githubDbPromise;
}

function normalize(str: string): string {
  return str.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

function scoreMatch(candidateName: string, query: string): number {
  const c = normalize(candidateName);
  const q = normalize(query);
  if (!c || !q) return 0;
  if (c === q) return 100;
  if (c.includes(q)) return 85;
  const qTokens = q.split(' ').filter((t) => t.length > 1);
  if (qTokens.length === 0) return 0;
  let hits = 0;
  for (const tok of qTokens) {
    if (c.includes(tok)) hits += 1;
  }
  return Math.round((hits / qTokens.length) * 70);
}

async function fetchFromExerciseDb(query: string): Promise<ExerciseMediaResult | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5500);
    const url = `${EXERCISEDB_ENDPOINT}?search=${encodeURIComponent(query)}&limit=8`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const json = (await res.json()) as { data?: ExerciseDbApiItem[] } | ExerciseDbApiItem[];
    const list: ExerciseDbApiItem[] = Array.isArray(json)
      ? json
      : Array.isArray(json?.data)
        ? json.data
        : [];
    const withGif = list.filter((item) => typeof item?.gifUrl === 'string' && item.gifUrl.startsWith('http'));
    if (withGif.length === 0) return null;
    withGif.sort((a, b) => scoreMatch(b.name || '', query) - scoreMatch(a.name || '', query));
    const best = withGif[0];
    return {
      source: 'exercisedb',
      gifUrl: best.gifUrl,
      title: best.name,
    };
  } catch {
    return null;
  }
}

async function fetchFromGithubFallback(
  queries: string[],
  exactName?: string
): Promise<ExerciseMediaResult | null> {
  const db = await loadGithubExercises();
  if (!db.length) return null;

  const candidates = db.filter((item) => Array.isArray(item.images) && item.images.length > 0);
  if (!candidates.length) return null;

  if (exactName) {
    const exact = candidates.find((c) => normalize(c.name || '') === normalize(exactName));
    if (exact && exact.images?.length) {
      return {
        source: 'github',
        frames: exact.images.map((p) => `${GITHUB_IMG_BASE}${p}`),
        title: exact.name,
      };
    }
  }

  let bestItem: GithubExerciseItem | null = null;
  let bestScore = 0;

  for (const q of queries) {
    for (const item of candidates) {
      const s = scoreMatch(item.name || '', q);
      if (s > bestScore) {
        bestScore = s;
        bestItem = item;
      }
    }
    if (bestScore >= 75) break;
  }

  if (bestItem && bestItem.images?.length && bestScore >= 35) {
    return {
      source: 'github',
      frames: bestItem.images.map((p) => `${GITHUB_IMG_BASE}${p}`),
      title: bestItem.name,
    };
  }

  return null;
}

export function clearExerciseMemoryCache(exerciseId: string): void {
  memoryCache.delete(exerciseId);
  const existingUrl = customObjectUrlMap.get(exerciseId);
  if (existingUrl) {
    URL.revokeObjectURL(existingUrl);
    customObjectUrlMap.delete(exerciseId);
  }
}

export async function resolveExerciseMedia(
  exercise: ExerciseDefinition,
  customOverride?: ExerciseMediaResult
): Promise<ExerciseMediaResult> {
  // 1. Check permanent IndexedDB custom upload first
  const customRecord = await getCustomMediaRecord(exercise.id);
  if (customRecord && customRecord.blob) {
    const cachedUrl = customObjectUrlMap.get(exercise.id);
    const objectUrl = cachedUrl || URL.createObjectURL(customRecord.blob);
    customObjectUrlMap.set(exercise.id, objectUrl);
    return {
      source: 'custom',
      gifUrl: objectUrl,
      mimeType: customRecord.mimeType,
      isVideo: customRecord.mimeType.startsWith('video/'),
      title: customRecord.fileName,
    };
  }

  // 2. Manual selected search override (from Custom Sport builder)
  if (customOverride && (customOverride.gifUrl || customOverride.frames?.length)) {
    return customOverride;
  }

  // 3. In-memory cache
  const memHit = memoryCache.get(exercise.id);
  if (memHit) return memHit;

  // 4. Persistent localStorage cache
  const cache = loadMediaCache();
  const cacheKey = normalize(exercise.searchQuery);
  if (cache[cacheKey] && (cache[cacheKey].gifUrl || cache[cacheKey].frames?.length)) {
    memoryCache.set(exercise.id, cache[cacheKey]);
    return cache[cacheKey];
  }

  // 5. Primary Source: ExerciseDB V1 Free API
  const queries = [exercise.searchQuery, ...(exercise.fallbackQueries || [])];
  for (const q of queries.slice(0, 2)) {
    const apiRes = await fetchFromExerciseDb(q);
    if (apiRes) {
      memoryCache.set(exercise.id, apiRes);
      cache[cacheKey] = apiRes;
      saveMediaCache(cache);
      return apiRes;
    }
  }

  // 6. Automatic Fallback: yuhonas/free-exercise-db GitHub photo pairs (0.jpg <-> 1.jpg)
  const ghRes = await fetchFromGithubFallback(queries, exercise.githubExactName);
  if (ghRes) {
    memoryCache.set(exercise.id, ghRes);
    cache[cacheKey] = ghRes;
    saveMediaCache(cache);
    return ghRes;
  }

  return { source: 'none' };
}

export async function searchExerciseMediaCatalog(query: string): Promise<ExerciseMediaResult[]> {
  const clean = query.trim();
  if (!clean) return [];
  const results: ExerciseMediaResult[] = [];

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`${EXERCISEDB_ENDPOINT}?search=${encodeURIComponent(clean)}&limit=6`, {
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (res.ok) {
      const json = (await res.json()) as { data?: ExerciseDbApiItem[] } | ExerciseDbApiItem[];
      const list: ExerciseDbApiItem[] = Array.isArray(json)
        ? json
        : Array.isArray(json?.data)
          ? json.data
          : [];
      for (const item of list.slice(0, 6)) {
        if (item.gifUrl) {
          results.push({
            source: 'exercisedb',
            gifUrl: item.gifUrl,
            title: item.name || clean,
          });
        }
      }
    }
  } catch {
    // Fallback below
  }

  if (results.length < 3) {
    const gh = await loadGithubExercises();
    const scored = gh
      .filter((item) => Array.isArray(item.images) && item.images.length > 0)
      .map((item) => ({ item, score: scoreMatch(item.name || '', clean) }))
      .filter((x) => x.score >= 30)
      .sort((a, b) => b.score - a.score)
      .slice(0, 4);

    for (const { item } of scored) {
      if (item.images?.length) {
        results.push({
          source: 'github',
          frames: item.images.map((p) => `${GITHUB_IMG_BASE}${p}`),
          title: item.name || clean,
        });
      }
    }
  }

  return results;
}
