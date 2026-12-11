import { Capacitor } from '@capacitor/core';
import type { SavedMatch } from '../types';
import { LEGACY_MATCHES_KEY, mergeMatches } from './matchStore';

// One file carries everything a player needs on a new phone: every saved game, the profile,
// stats, rating, what the AI learned and the settings. The app stays fully offline.
interface BackupFile {
  app: 'co-up';
  kind: 'backup';
  version: 1;
  exportedAt: number;
  matches: SavedMatch[];
  storage: Record<string, string>;
}

// Old local accounts (password hashes) are no longer used and never leave the phone.
const SKIP_KEYS = new Set([LEGACY_MATCHES_KEY, 'co_up_saved_active_game', 'co_up_registered_accounts']);

function collectStorage(): Record<string, string> {
  const out: Record<string, string> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key || !key.startsWith('co_up_') || SKIP_KEYS.has(key)) continue;
    const value = localStorage.getItem(key);
    if (value !== null) out[key] = value;
  }
  return out;
}

export function backupFileName(now = new Date()) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `co-up-sao-luu-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}.json`;
}

/** Writes the backup and lets the player choose where it goes (Drive, Zalo, Files...). */
export async function exportBackup(matches: SavedMatch[]): Promise<void> {
  const file: BackupFile = { app: 'co-up', kind: 'backup', version: 1, exportedAt: Date.now(), matches, storage: collectStorage() };
  const text = JSON.stringify(file);
  const name = backupFileName();
  if (Capacitor.isNativePlatform()) {
    const { Filesystem, Directory, Encoding } = await import('@capacitor/filesystem');
    const { Share } = await import('@capacitor/share');
    const written = await Filesystem.writeFile({ path: name, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 });
    await Share.share({ title: 'Sao lưu Cờ úp', files: [written.uri], dialogTitle: 'Lưu file sao lưu vào…' });
    return;
  }
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url; link.download = name;
  document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export interface ImportResult { matches: SavedMatch[]; added: number; settingsRestored: number }

/**
 * Merges a backup into this device without deleting anything here:
 * games are added unless already present; profile, stats and settings are taken from the
 * file only where this device has none yet, or when this device has no games at all (a new phone).
 */
export function importBackup(text: string, current: SavedMatch[]): ImportResult {
  let data: unknown;
  try { data = JSON.parse(text); } catch { throw new Error('File không đúng định dạng sao lưu Cờ úp.'); }
  const file = data as Partial<BackupFile> | SavedMatch[];
  // Older exports were a bare list of games.
  const incoming = Array.isArray(file) ? file : file && (file as BackupFile).app === 'co-up' ? (file as BackupFile).matches : null;
  if (!Array.isArray(incoming)) throw new Error('File không đúng định dạng sao lưu Cờ úp.');
  const freshDevice = current.length === 0;
  const { matches, added } = mergeMatches(current, incoming);
  let settingsRestored = 0;
  const storage = !Array.isArray(file) && file.storage && typeof file.storage === 'object' ? file.storage : {};
  for (const [key, value] of Object.entries(storage)) {
    if (!key.startsWith('co_up_') || SKIP_KEYS.has(key) || typeof value !== 'string') continue;
    if (!freshDevice && localStorage.getItem(key) !== null) continue;
    try { localStorage.setItem(key, value); settingsRestored++; } catch {}
  }
  return { matches, added, settingsRestored };
}
