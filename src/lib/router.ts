import { useSyncExternalStore } from 'react';

/** Addresses live after the "#", so the site works on any static host without server rules. */
const read = () => window.location.hash.slice(1) || '/';
const listen = (changed: () => void) => {
  window.addEventListener('hashchange', changed);
  return () => window.removeEventListener('hashchange', changed);
};

export const useRoute = () => useSyncExternalStore(listen, read, () => '/');
export const to = (path: string) => `#${path}`;
export const go = (path: string) => {
  window.location.hash = path;
};
