import { createDoubleEscapeHandler, quickExit } from './quick-exit';

/** Wires the quick-exit link and the double-Escape shortcut. Progressive enhancement:
 *  without JS the link still navigates to the neutral site. */
export function initQuickExit(): void {
  const link = document.querySelector<HTMLAnchorElement>('a[data-quick-exit]');
  if (!link) return;
  // The neutral destination, from the link itself (set by src/components/QuickExit.astro from site.quickExitUrl).
  const url = link.href;
  const leave = () => quickExit(window, url);

  link.addEventListener('click', (event) => {
    event.preventDefault();
    leave();
  });
  document.addEventListener('keydown', createDoubleEscapeHandler(leave));
}
