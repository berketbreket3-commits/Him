import { AppState, CustomMediaRecord, ExerciseMediaResult } from '../types';
import { createSeedState } from '../data/program';

const STATE_KEY = 'haile90_app_state_v1';
const MEDIA_CACHE_KEY = 'haile90_exercise_media_cache_v1';
const IDB_NAME = 'haile90_offline_db';
const IDB_VERSION = 1;
const STORE_CUSTOM_MEDIA = 'custom_media';

function openDB(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    try {
      const request = indexedDB.open(IDB_NAME, IDB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_CUSTOM_MEDIA)) {
          db.createObjectStore(STORE_CUSTOM_MEDIA, { keyPath: 'exerciseId' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export function loadAppState(): AppState {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (!raw) return createSeedState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const seed = createSeedState();
    return {
      ...seed,
      ...parsed,
      exerciseProgress: { ...seed.exerciseProgress, ...(parsed.exerciseProgress || {}) },
      customExercises: { ...seed.customExercises, ...(parsed.customExercises || {}) },
      customExerciseOverrides: parsed.customExerciseOverrides || {},
      sessionLogs: parsed.sessionLogs || seed.sessionLogs,
      weightLogs: parsed.weightLogs || seed.weightLogs,
      routines: parsed.routines || seed.routines,
    };
  } catch {
    return createSeedState();
  }
}

export function saveAppState(state: AppState): void {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch {
    // Quota protection
  }
}

export function loadMediaCache(): Record<string, ExerciseMediaResult> {
  try {
    const raw = localStorage.getItem(MEDIA_CACHE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, ExerciseMediaResult>) : {};
  } catch {
    return {};
  }
}

export function saveMediaCache(cache: Record<string, ExerciseMediaResult>): void {
  try {
    localStorage.setItem(MEDIA_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // Ignore storage quota issues
  }
}

export async function saveCustomMediaFile(exerciseId: string, file: File): Promise<string> {
  const db = await openDB();
  const record: CustomMediaRecord = {
    exerciseId,
    blob: file,
    mimeType: file.type || 'image/gif',
    fileName: file.name,
    updatedAt: new Date().toISOString(),
  };

  if (db) {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_CUSTOM_MEDIA, 'readwrite');
      tx.objectStore(STORE_CUSTOM_MEDIA).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  return URL.createObjectURL(file);
}

export async function getCustomMediaRecord(exerciseId: string): Promise<CustomMediaRecord | null> {
  const db = await openDB();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_CUSTOM_MEDIA, 'readonly');
      const req = tx.objectStore(STORE_CUSTOM_MEDIA).get(exerciseId);
      req.onsuccess = () => resolve((req.result as CustomMediaRecord) || null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function deleteCustomMediaRecord(exerciseId: string): Promise<void> {
  const db = await openDB();
  if (!db) return;
  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE_CUSTOM_MEDIA, 'readwrite');
    tx.objectStore(STORE_CUSTOM_MEDIA).delete(exerciseId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

export function exportBackupJson(state: AppState): void {
  const blob = new Blob([JSON.stringify({ app: 'Haile 90', exportedAt: new Date().toISOString(), state }, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `haile90-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function importBackupJson(file: File): Promise<AppState | null> {
  try {
    const text = await file.text();
    const parsed = JSON.parse(text) as { state?: AppState } & Partial<AppState>;
    const candidate = parsed.state || (parsed as AppState);
    if (!candidate || typeof candidate !== 'object' || !candidate.exerciseProgress) {
      return null;
    }
    const seed = createSeedState();
    return {
      ...seed,
      ...candidate,
    };
  } catch {
    return null;
  }
}
