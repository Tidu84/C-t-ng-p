import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { SavedMatch } from '../types';
import { mergeMatches } from './matchStore';
import { importBackup } from './backup';

const game = (id: string, timestamp: number, moves = 2): SavedMatch => ({
  id, timestamp, dateStr: '', playerName: 'A', playerAvatar: '', gameMode: 'ai', difficulty: 'hard',
  winner: 'red', totalMoves: moves, initialBoard: [[null]],
  moves: Array.from({ length: moves }, (_, i) => ({ notation: 'm' + i } as SavedMatch['moves'][number])),
});

function fakeStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  (globalThis as any).localStorage = {
    get length() { return data.size; },
    key: (i: number) => [...data.keys()][i] ?? null,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => { data.set(k, String(v)); },
    removeItem: (k: string) => { data.delete(k); },
  };
  return data;
}

test('merging keeps existing games and skips the same game under another id', () => {
  const { matches, added } = mergeMatches([game('a', 1)], [game('a', 1), game('b', 1), game('c', 3)]);
  assert.equal(added, 1);
  assert.deepEqual(matches.map((m) => m.id), ['c', 'a']);
});

test('import on a phone with games only fills settings it lacks', () => {
  const store = fakeStorage({ co_up_lite_mode: 'true' });
  const file = JSON.stringify({ app: 'co-up', kind: 'backup', version: 1, exportedAt: 0, matches: [game('x', 5)],
    storage: { co_up_lite_mode: 'false', co_up_player_profile: '{"name":"T"}', other_app: '1' } });
  const result = importBackup(file, [game('a', 1)]);
  assert.equal(result.added, 1);
  assert.equal(store.get('co_up_lite_mode'), 'true');
  assert.equal(store.get('co_up_player_profile'), '{"name":"T"}');
  assert.equal(store.has('other_app'), false);
});

test('import on a new phone restores settings and accepts an old bare list of games', () => {
  const store = fakeStorage({ co_up_lite_mode: 'true' });
  const file = JSON.stringify({ app: 'co-up', kind: 'backup', version: 1, exportedAt: 0, matches: [game('x', 5)], storage: { co_up_lite_mode: 'false' } });
  assert.equal(importBackup(file, []).settingsRestored, 1);
  assert.equal(store.get('co_up_lite_mode'), 'false');
  assert.equal(importBackup(JSON.stringify([game('y', 9)]), []).added, 1);
  assert.throws(() => importBackup('{"hello":1}', []));
});
