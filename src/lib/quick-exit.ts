/**
 * Quick exit (F7). Privacy-critical: see docs/adr/002-urls-e-privacidade.md.
 *
 * - Clears all session state the site may have written.
 * - Replaces the current history entry with a neutral site (location.replace),
 *   so the Back button does not return here.
 * - Can be triggered by the button or by pressing Escape twice quickly.
 *
 * A web page cannot erase earlier history entries; the UI says so honestly.
 */

export interface ExitTarget {
  sessionStorage?: Pick<Storage, 'clear'>;
  location: Pick<Location, 'replace'>;
}

/** Hooks other modules register to wipe in-memory state on exit. */
const memoryWipers = new Set<() => void>();

export function onQuickExit(wipe: () => void): void {
  memoryWipers.add(wipe);
}

export function quickExit(target: ExitTarget, url: string): void {
  for (const wipe of memoryWipers) {
    try {
      wipe();
    } catch {
      // Never let a failing wiper block the exit.
    }
  }
  try {
    target.sessionStorage?.clear();
  } catch {
    // Storage may be unavailable (privacy modes); leaving is what matters.
  }
  target.location.replace(url);
}

/** Maximum time between the two Escape presses, in milliseconds. */
export const DOUBLE_ESC_WINDOW_MS = 1000;

/**
 * Returns a key handler that calls `onTrigger` when Escape is pressed
 * twice within `windowMs`. `now` is injectable for tests.
 */
export function createDoubleEscapeHandler(
  onTrigger: () => void,
  windowMs: number = DOUBLE_ESC_WINDOW_MS,
  now: () => number = () => performance.now(),
): (event: Pick<KeyboardEvent, 'key' | 'repeat'>) => void {
  let lastPress = Number.NEGATIVE_INFINITY;
  return (event) => {
    if (event.key !== 'Escape' || event.repeat) return;
    const t = now();
    if (t - lastPress <= windowMs) {
      lastPress = Number.NEGATIVE_INFINITY;
      onTrigger();
    } else {
      lastPress = t;
    }
  };
}
