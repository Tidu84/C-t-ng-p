import type { SavedMatch } from '../types';

// Finished games are kept in IndexedDB: localStorage stops at about 5 MB, which is only
// a hundred or so full games. Every game is kept for review and, later, to teach the AI.
const DB_NAME = 'co_up_data';
const STORE = 'kv';
const MATCHES_KEY = 'saved_matches';
export const LEGACY_MATCHES_KEY = 'co_up_saved_matches';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') { reject(new Error('IndexedDB unavailable')); return; }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => { request.result.createObjectStore(STORE); };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function idbGet<T>(key: string): Promise<T | undefined> {
  const db = await openDb();
  try {
    return await new Promise<T | undefined>((resolve, reject) => {
      const request = db.transaction(STORE, 'readonly').objectStore(STORE).get(key);
      request.onsuccess = () => resolve(request.result as T | undefined);
      request.onerror = () => reject(request.error);
    });
  } finally { db.close(); }
}

async function idbSet(key: string, value: unknown): Promise<void> {
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally { db.close(); }
}

function readLegacy(): SavedMatch[] {
  try {
    const raw = localStorage.getItem(LEGACY_MATCHES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch { return []; }
}

/** All saved games, newest first. Moves games found in localStorage (older versions) over. */
export async function loadMatches(): Promise<SavedMatch[]> {
  try {
    const stored = (await idbGet<SavedMatch[]>(MATCHES_KEY)) ?? [];
    const legacy = readLegacy();
    if (!legacy.length) return stored;
    const merged = mergeMatches(stored, legacy).matches;
    await idbSet(MATCHES_KEY, merged);
    try { localStorage.removeItem(LEGACY_MATCHES_KEY); } catch {}
    return merged;
  } catch {
    return readLegacy();
  }
}

/** Saves the whole list. Returns false if nothing could store it (the caller should warn). */
export async function saveMatches(matches: SavedMatch[]): Promise<boolean> {
  try {
    await idbSet(MATCHES_KEY, matches);
    return true;
  } catch {
    try { localStorage.setItem(LEGACY_MATCHES_KEY, JSON.stringify(matches)); return true; } catch { return false; }
  }
}

const signature = (m: SavedMatch) =>
  `${m.timestamp}|${m.totalMoves}|${m.moves?.[0]?.notation ?? ''}|${m.moves?.[m.moves.length - 1]?.notation ?? ''}`;

/** Union of both lists, keeping what is already here; the same game is never kept twice. */
export function mergeMatches(current: SavedMatch[], incoming: SavedMatch[]): { matches: SavedMatch[]; added: number } {
  const ids = new Set(current.map((m) => m.id));
  const sigs = new Set(current.map(signature));
  const fresh: SavedMatch[] = [];
  for (const m of incoming) {
    if (!m || typeof m.id !== 'string' || !Array.isArray(m.moves) || !Array.isArray(m.initialBoard)) continue;
    const sig = signature(m);
    if (ids.has(m.id) || sigs.has(sig)) continue;
    ids.add(m.id); sigs.add(sig); fresh.push(m);
  }
  const matches = [...current, ...fresh].sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
  return { matches, added: fresh.length };
}
