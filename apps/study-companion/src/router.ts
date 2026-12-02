import { useSyncExternalStore } from 'react';

/** Minimal hash router: #/topics/P2-3 → ['topics', 'P2-3']. Hash URLs work on any static host offline. */

function current(): string {
  return location.hash.replace(/^#\/?/, '') || 'today';
}

function subscribe(cb: () => void) {
  window.addEventListener('hashchange', cb);
  return () => window.removeEventListener('hashchange', cb);
}

export function useRoute(): string[] {
  const path = useSyncExternalStore(subscribe, current, () => 'today');
  return path.split('/').filter(Boolean).map(decodeURIComponent);
}

export function navigate(path: string, opts: { replace?: boolean } = {}) {
  const hash = `#/${path.replace(/^\/+/, '')}`;
  if (opts.replace) history.replaceState(null, '', hash);
  else location.hash = hash;
  if (opts.replace) window.dispatchEvent(new HashChangeEvent('hashchange'));
}

/** Back arrows go to the parent screen, which is predictable in an installed app with no browser chrome. */
export function goBack(parent: string) {
  navigate(parent);
}
