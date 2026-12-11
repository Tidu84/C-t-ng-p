/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Unified Shared AudioContext Manager
 * Single source of truth for Web Audio throughout the entire application.
 * Prevents multiple AudioContext limit exhaustion, unifies hardware unlock on user gestures,
 * and ensures 100% reliable sound playback across all devices and browsers.
 */

let sharedContext: AudioContext | null = null;
let unlockListenersAttached = false;
let visibilityListenerAttached = false;

// Battery: stop the audio thread while the app is in the background or the screen is off.
function attachVisibilityPause() {
  if (visibilityListenerAttached || typeof document === 'undefined') return;
  visibilityListenerAttached = true;
  document.addEventListener('visibilitychange', () => {
    const ctx = sharedContext;
    if (!ctx) return;
    if (document.hidden) {
      if (ctx.state === 'running') void ctx.suspend().catch(() => {});
    } else if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
  });
}

export function getSharedAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;

  if (!sharedContext) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      try {
        sharedContext = new AudioCtx();
        attachVisibilityPause();
      } catch {
        sharedContext = null;
      }
    }
  }

  return sharedContext;
}

export function unlockAudioContext(): Promise<void> {
  const ctx = getSharedAudioContext();
  if (ctx && ctx.state === 'suspended') {
    return ctx.resume();
  }
  return Promise.resolve();
}

/**
 * Attaches global gesture listeners to unlock AudioContext on the first interaction
 */
export function initGlobalAudioUnlock(onUnlocked?: () => void) {
  if (typeof window === 'undefined' || unlockListenersAttached) return;
  unlockListenersAttached = true;

  const tryUnlock = () => {
    unlockAudioContext()
      .then(() => {
        onUnlocked?.();
      })
      .catch(() => {});
  };

  const events = ['pointerdown', 'touchstart', 'touchend', 'mousedown', 'keydown', 'click'];
  const handler = () => {
    tryUnlock();
    const ctx = getSharedAudioContext();
    if (ctx && ctx.state === 'running') {
      events.forEach((evt) => window.removeEventListener(evt, handler, true));
    }
  };

  events.forEach((evt) => {
    window.addEventListener(evt, handler, { capture: true, passive: true });
  });

  // Also try immediately
  tryUnlock();
}
