import { useState, useEffect, useRef, useCallback } from 'react';

// Module-level cache - survives component unmount, lives for app session
const stateCache = new Map<string, any>();
const scrollCache = new Map<string, number>();

/**
 * Like useState but persists the value across component unmount/remount.
 * Keyed by a unique string per view+field.
 */
export function usePersistedState<T>(key: string, defaultValue: T): [T, (v: T | ((prev: T) => T)) => void] {
  const [value, setValueRaw] = useState<T>(() =>
    stateCache.has(key) ? stateCache.get(key) : defaultValue
  );

  const setValue = useCallback((v: T | ((prev: T) => T)) => {
    setValueRaw(prev => {
      const next = typeof v === 'function' ? (v as (prev: T) => T)(prev) : v;
      stateCache.set(key, next);
      return next;
    });
  }, [key]);

  return [value, setValue];
}

/**
 * Saves and restores scroll position for a scrollable container.
 * Returns a ref to attach to the scroll container.
 */
export function useScrollRestore(key: string) {
  const ref = useRef<HTMLDivElement>(null);
  const restored = useRef(false);

  // Restore scroll position after first render
  useEffect(() => {
    const el = ref.current;
    const saved = scrollCache.get(key);
    if (el && saved != null && !restored.current) {
      // Use requestAnimationFrame to ensure the virtualizer has rendered
      requestAnimationFrame(() => {
        el.scrollTop = saved;
      });
      restored.current = true;
    }
  }, [key]);

  // Save scroll position on unmount
  useEffect(() => {
    const el = ref.current;
    return () => {
      if (el) {
        scrollCache.set(key, el.scrollTop);
      }
    };
  }, [key]);

  return ref;
}
