import { useSyncExternalStore } from 'react';
import type { AiThinkingStats } from '../types';

// Live search progress lives outside App state so a progress tick re-renders only the
// thinking panel, not the whole board (and the 3D scene) every half second.
let current: AiThinkingStats | null = null;
const listeners = new Set<() => void>();

export function setAiStats(next: AiThinkingStats | null) {
  if (next === current) return;
  current = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function useAiStats(): AiThinkingStats | null {
  return useSyncExternalStore(subscribe, () => current, () => null);
}
