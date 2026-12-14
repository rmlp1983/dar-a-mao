/**
 * Runs on every page: registers the service worker (F9) after the page has loaded, and
 * shows the discreet offline notice while there is no connection.
 */
export function initApp(root: Document = document) {
  // The offline notice in the layout ("Sem internet…"), if the page has one.
  const notice = root.querySelector<HTMLElement>('[data-offline]');
  if (notice) {
    // Shows the notice while offline and hides it when the connection returns.
    const update = () => {
      notice.hidden = navigator.onLine;
    };
    addEventListener('online', update);
    addEventListener('offline', update);
    update();
  }
  // The service worker only runs in the production build, so development stays uncached.
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Offline support is an extra: the site works without it.
      });
    });
  }
}
