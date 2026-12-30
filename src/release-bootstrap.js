// BoxLab release bootstrap — cache-busting updater.
// If a stale HTML shell survives the first build redirect, retry with a fresh
// reload nonce instead of accepting the stale document indefinitely.
(() => {
  const titleMatch = document.title.match(/BoxLab\s+v([^\s]+)/i);
  const running = titleMatch?.[1] || null;
  // This classic head script executes before any legacy module can stamp the
  // title/label. Keep the loaded HTML identity separate from mutable UI metadata.
  if (running && !Object.hasOwn(globalThis, '__boxlabLoadedShellVersion')) {
    Object.defineProperty(globalThis, '__boxlabLoadedShellVersion', { value: running });
  }
  function switchOnlineRelease(latest) {
      latest=String(latest||'').trim();
      if (!latest || latest === running) return;
      // An explicitly prepared release is coherent; updates go through the
      // Offline panel instead of a forced redirect to a mixed cache generation.
      const pinned=new URL(window.location.href).searchParams.get('offline-release');
      if(pinned===running&&globalThis.navigator?.serviceWorker?.controller)return;
      // A late manifest response must not discard an editor with edits.
      const recovery=globalThis.__boxlabProjectRecovery;
      if(recovery?.blocksReload?.()||(!recovery&&globalThis.__boxlabObjectManager))return;

      const target = new URL(window.location.href);
      // GitHub Pages advertises a ten-minute HTML cache. A directory reload can
      // reuse its stale response in Safari; request the explicit document path
      // as well as a fresh URL when a newer release is already known.
      if (target.pathname.endsWith('/')) target.pathname += 'index.html';
      const previousLatest = sessionStorage.getItem('boxlab-refresh-latest');
      const attempts = previousLatest === latest
        ? Number(sessionStorage.getItem('boxlab-refresh-attempts') || 0)
        : 0;

      // Safari/GitHub Pages can briefly serve a stale HTML shell even after
      // version.json has advanced. Do not permanently strand the session after
      // three retries. Escalate the cache-buster instead, then keep retry state
      // bounded per page load.
      const nextAttempt = attempts + 1;
      sessionStorage.setItem('boxlab-refresh-latest', latest);
      sessionStorage.setItem('boxlab-refresh-attempts', String(nextAttempt));
      target.searchParams.set('build', latest);
      target.searchParams.set('_reload', String(Date.now()));
      target.searchParams.set('_attempt', String(nextAttempt));
      if (nextAttempt > 6) {
        sessionStorage.setItem('boxlab-refresh-attempts', '0');
        target.searchParams.set('_fresh', String(Date.now()));
      }
      window.location.replace(target.href);
  }
  globalThis.__boxlabRefreshOnlineRelease=switchOnlineRelease;
  const manifestUrl = new URL('./version.json', window.location.href);
  manifestUrl.searchParams.set('_', String(Date.now()));
  fetch(manifestUrl, { cache: 'no-store', credentials: 'same-origin' })
    .then(response => response.ok ? response.json() : Promise.reject(new Error(`release manifest ${response.status}`)))
    .then(data => switchOnlineRelease(data?.version))
    .catch(error => console.warn('BoxLab release check failed', error));
})();
