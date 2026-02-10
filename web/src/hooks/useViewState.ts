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

/**
 * Like useScrollRestore but returns a callback ref that can do additional setup.
 * Use when you need both scroll restoration AND custom logic (e.g., ResizeObserver).
 */
export function useScrollRestoreCallback(
  key: string,
  onMount?: (node: HTMLDivElement) => (() => void) | void
) {
  const nodeRef = useRef<HTMLDivElement | null>(null);
  const cleanupRef = useRef<(() => void) | void>();
  const restored = useRef(false);

  // Restore scroll on mount
  useEffect(() => {
    const el = nodeRef.current;
    const saved = scrollCache.get(key);
    if (el && saved != null && !restored.current) {
      requestAnimationFrame(() => {
        el.scrollTop = saved;
      });
      restored.current = true;
    }
  }, [key]);

  // Save scroll on unmount
  useEffect(() => {
    return () => {
      const el = nodeRef.current;
      if (el) {
        scrollCache.set(key, el.scrollTop);
      }
      // Run cleanup from onMount callback
      if (cleanupRef.current) {
        cleanupRef.current();
      }
    };
  }, [key]);

  // Callback ref that stores the node and runs onMount
  const callbackRef = useCallback(
    (node: HTMLDivElement | null) => {
      // Cleanup previous if any
      if (cleanupRef.current) {
        cleanupRef.current();
        cleanupRef.current = undefined;
      }

      nodeRef.current = node;

      if (node && onMount) {
        cleanupRef.current = onMount(node);
      }
    },
    [onMount]
  );

  return { ref: callbackRef, nodeRef };
}
