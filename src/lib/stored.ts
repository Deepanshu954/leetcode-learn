import { useCallback, useSyncExternalStore } from 'react';

/** A value kept in this browser and shared by every component that asks for the same name. */
const PREFIX = 'leetcode-learn:';
const watchers = new Set<() => void>();
const fallback = new Map<string, string>(); // when storage is blocked, for example in a private window

function read(name: string): string | null {
  try {
    return localStorage.getItem(PREFIX + name) ?? fallback.get(name) ?? null;
  } catch {
    return fallback.get(name) ?? null;
  }
}

function write(name: string, value: string) {
  fallback.set(name, value);
  try {
    localStorage.setItem(PREFIX + name, value);
  } catch {
    /* kept in memory instead */
  }
  watchers.forEach((notify) => notify());
}

const listen = (changed: () => void) => {
  watchers.add(changed);
  window.addEventListener('storage', changed);
  return () => {
    watchers.delete(changed);
    window.removeEventListener('storage', changed);
  };
};

export function useStored<T>(name: string, initial: T): [T, (next: T) => void] {
  const raw = useSyncExternalStore(listen, () => read(name), () => null);
  let value = initial;
  if (raw !== null) {
    try {
      value = JSON.parse(raw) as T;
    } catch {
      /* not ours, or damaged: start over */
    }
  }
  const set = useCallback((next: T) => write(name, JSON.stringify(next)), [name]);
  return [value, set];
}
