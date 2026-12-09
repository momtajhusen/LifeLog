import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useMemo, useState } from 'react';

function idOf(item: { _id?: string; id?: string }): string {
  return String(item._id || item.id || '');
}

/** Merge server list with a saved id order (unknown ids append at end). */
export function applyOrder<T extends { _id?: string; id?: string }>(
  items: T[],
  order: string[],
): T[] {
  if (!items.length || !order.length) return items;
  const map = new Map(items.map((item) => [idOf(item), item]));
  const seen = new Set<string>();
  const out: T[] = [];
  for (const id of order) {
    const hit = map.get(id);
    if (hit) {
      out.push(hit);
      seen.add(id);
    }
  }
  for (const item of items) {
    const id = idOf(item);
    if (id && !seen.has(id)) out.push(item);
  }
  return out;
}

/**
 * Client-side list order (long-press drag). Persists id sequence in AsyncStorage.
 */
export function useOrderedList<T extends { _id?: string; id?: string }>(
  storageKey: string,
  items: T[],
) {
  const [order, setOrder] = useState<string[]>([]);

  useEffect(() => {
    let alive = true;
    void AsyncStorage.getItem(storageKey).then((raw) => {
      if (!alive || !raw) return;
      try {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed) && parsed.every((x) => typeof x === 'string')) {
          setOrder(parsed);
        }
      } catch {
        /* ignore */
      }
    });
    return () => {
      alive = false;
    };
  }, [storageKey]);

  const ordered = useMemo(() => applyOrder(items, order), [items, order]);

  const onReorder = useCallback(
    (nextVisible: T[]) => {
      const nextIds = nextVisible.map(idOf).filter(Boolean);
      setOrder((prev) => {
        const base = prev.length ? prev : items.map(idOf).filter(Boolean);
        const visibleSet = new Set(nextIds);
        let i = 0;
        const merged = base.map((id) => (visibleSet.has(id) ? nextIds[i++]! : id));
        while (i < nextIds.length) merged.push(nextIds[i++]!);
        const mergedSet = new Set(merged);
        for (const item of items) {
          const id = idOf(item);
          if (id && !mergedSet.has(id)) {
            merged.push(id);
            mergedSet.add(id);
          }
        }
        void AsyncStorage.setItem(storageKey, JSON.stringify(merged));
        return merged;
      });
    },
    [items, storageKey],
  );

  return { ordered, onReorder };
}
