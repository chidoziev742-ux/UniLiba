/**
 * Registers the UniLiba service worker (production only, scoped to this app).
 * Safe update flow: when a new worker takes control, users are informed via a
 * console notice and the next reload picks up the new version.
 */
export function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return;

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/uniliba-sw.js', { scope: '/' }).catch(() => {
      /* registration is best-effort; app works fully online without it */
    });

    navigator.serviceWorker?.addEventListener?.('controllerchange', () => {
      // A new version took control — reload once so the update applies cleanly.
      if (!sessionStorage.getItem('uniliba-sw-reloaded')) {
        sessionStorage.setItem('uniliba-sw-reloaded', '1');
        window.location.reload();
      }
    });
  });
}
