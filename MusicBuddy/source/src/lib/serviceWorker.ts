export function registerServiceWorker(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  window.addEventListener(
    'load',
    () => {
      const base = import.meta.env.BASE_URL;
      void navigator.serviceWorker
        .register(`${base}sw.js`, { scope: base })
        .then((registration) => {
          void registration.update();
          window.setInterval(() => void registration.update(), 60_000);

          let refreshing = false;
          navigator.serviceWorker.addEventListener('controllerchange', () => {
            if (refreshing) return;
            refreshing = true;
            window.location.reload();
          });
        })
        .catch(() => {
          // Offline caching is a progressive enhancement; the app works without it.
        });
    },
    { once: true },
  );
}
