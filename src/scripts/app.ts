/**
 * Runs on every page: registers the service worker (F9) after the page has loaded, and
 * shows the discreet offline notice while there is no connection.
 */
export function initApp(root: Document = document) {
  const notice = root.querySelector<HTMLElement>('[data-offline]');
  if (notice) {
    const update = () => {
      notice.hidden = navigator.onLine;
    };
    addEventListener('online', update);
    addEventListener('offline', update);
    update();
  }
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Offline support is an extra: the site works without it.
      });
    });
  }
}
