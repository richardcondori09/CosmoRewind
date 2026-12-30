import type { IPoolStore, PoolItem } from '@/domain/animes/pool';

const KEY = 'cosmorewind:pool:v1';

function isPoolItem(value: unknown): value is PoolItem {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.uid === 'string' &&
    typeof v.titleRomaji === 'string' &&
    typeof v.seasonInfo === 'object' &&
    v.seasonInfo !== null
  );
}

/** Persistencia del pool en localStorage (sin backend). Tolera datos corruptos. */
export class LocalStoragePoolStore implements IPoolStore {
  load(): PoolItem[] | null {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return null;
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return null;
      const items = parsed.filter(isPoolItem);
      return items.length ? items : null;
    } catch {
      return null;
    }
  }

  save(items: readonly PoolItem[]): void {
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch {
      /* cuota/privado: el pool sigue en memoria */
    }
  }
}
