export const DEFAULT_ASSET_TYPE_ORDER = [
  'land_property',
  'gold_jewelry',
  'vehicle',
  'bank_fd',
  'shares',
  'insurance',
  'cash_savings',
  'other',
] as const;

export const DEFAULT_DOC_CATEGORY_ORDER = [
  'land',
  'identity',
  'vehicle',
  'insurance',
  'investment',
  'receipt',
  'other',
] as const;

export const DEFAULT_PLAN_CATEGORY_ORDER = [
  'home',
  'land',
  'vehicle',
  'education',
  'emergency',
  'trip',
  'wedding',
  'other',
] as const;

export const DEFAULT_NOTIFICATION_CATEGORY_ORDER = [
  'assets',
  'documents',
  'auth',
  'security',
  'system',
] as const;

/** Build a key -> count map from a list of items. */
export function countByKey<T>(
  items: readonly T[] | undefined,
  getKey: (item: T) => string | undefined | null,
): Record<string, number> {
  const counts: Record<string, number> = {};
  if (!items) return counts;
  for (const item of items) {
    const key = getKey(item);
    if (!key) continue;
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

/**
 * Sort categories/options by descending usage count, falling back to
 * a sensible family-vault default priority order when counts tie or are absent.
 * Any `'all'` entry always stays pinned at index 0.
 */
export function sortByUsage<T>(
  items: readonly T[],
  getKey: (item: T) => string,
  counts?: Record<string, number>,
  defaultOrder: readonly string[] = [],
): T[] {
  const rank = new Map<string, number>();
  defaultOrder.forEach((k, i) => rank.set(k, i));

  return [...items].sort((a, b) => {
    const ka = getKey(a);
    const kb = getKey(b);
    if (ka === 'all' && kb !== 'all') return -1;
    if (kb === 'all' && ka !== 'all') return 1;

    const ca = counts?.[ka] ?? 0;
    const cb = counts?.[kb] ?? 0;
    if (cb !== ca) return cb - ca;

    const ra = rank.get(ka) ?? 999;
    const rb = rank.get(kb) ?? 999;
    if (ra !== rb) return ra - rb;

    return 0;
  });
}
