import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { PoolItem } from '@/domain/animes/pool';
import type { AniListSearchResult } from '@/services/anilistClient';
import { parsePoolShareFromHash, poolItemsFromShare } from '@/lib/sharePool';

/** Pools independientes: el del torneo y el de la tierlist no se comparten. */
export type PoolKind = 'tournament' | 'tierlist';

export interface PoolApi {
  tournamentItems: readonly PoolItem[];
  tierlistItems: readonly PoolItem[];
  /** Preset por pool: torneo = 16 salvos; tierlist = los 18 de COSMOKING. */
  presetFor: (kind: PoolKind) => readonly PoolItem[];
  addToPool: (kind: PoolKind, result: AniListSearchResult) => boolean;
  removeFromPool: (kind: PoolKind, uid: string) => void;
  updateItem: (kind: PoolKind, uid: string, patch: Partial<Pick<PoolItem, 'opening' | 'ending' | 'note'>>) => void;
  restorePreset: (kind: PoolKind) => void;
  replaceItems: (kind: PoolKind, items: readonly PoolItem[]) => void;
  hasInPool: (kind: PoolKind, anilistId: number) => boolean;
}

const PoolContext = createContext<PoolApi | null>(null);

const KEYS: Record<PoolKind, string> = {
  // v2 en torneo: el preset pasa de 18 a 16 exactos (fuera Fragrant Flower y Rent-a-Girlfriend).
  tournament: 'cosmorewind:pool:tournament:v2',
  tierlist: 'cosmorewind:pool:tierlist:v1',
};
const LEGACY_KEY = 'cosmorewind:pool:v1';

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

function loadStored(key: string): PoolItem[] | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    const items = parsed.filter(isPoolItem);
    return items.length ? items : null;
  } catch {
    return null;
  }
}

function seasonLabel(result: AniListSearchResult): string {
  const parts = [result.season, result.seasonYear].filter(Boolean);
  return parts.length ? parts.join(' ') : 'Sin temporada';
}

/**
 * Pools del visitante, INDEPENDIENTES por sección (torneo ≠ tierlist),
 * persistidos en localStorage. El preset (18) es el punto de partida de
 * ambos; un enlace #pool=… compartido manda sobre lo guardado en ambos.
 */
export function PoolProvider({
  children,
  presets,
}: {
  children: ReactNode;
  /** Preset por pool (torneo y tierlist parten de listas distintas). */
  presets: Record<PoolKind, readonly PoolItem[]>;
}) {
  const presetsRef = useRef(presets);

  const initialFor = useCallback(
    (kind: PoolKind): PoolItem[] => {
      const shared = parsePoolShareFromHash(window.location.hash);
      if (shared) {
        const rebuilt = poolItemsFromShare(shared, presetsRef.current.tierlist);
        if (rebuilt.length) return rebuilt;
      }
      return (
        loadStored(KEYS[kind]) ??
        (kind === 'tierlist' ? loadStored(LEGACY_KEY) : null) ?? // migración del pool único anterior (solo tierlist)
        [...presetsRef.current[kind]]
      );
    },
    [],
  );

  const [tournamentItems, setTournamentItems] = useState<PoolItem[]>(() => initialFor('tournament'));
  const [tierlistItems, setTierlistItems] = useState<PoolItem[]>(() => initialFor('tierlist'));

  useEffect(() => {
    try {
      localStorage.setItem(KEYS.tournament, JSON.stringify(tournamentItems));
    } catch {
      /* memoria */
    }
  }, [tournamentItems]);

  useEffect(() => {
    try {
      localStorage.setItem(KEYS.tierlist, JSON.stringify(tierlistItems));
    } catch {
      /* memoria */
    }
  }, [tierlistItems]);

  const addToPool = useCallback(
    (kind: PoolKind, result: AniListSearchResult): boolean => {
      const current = kind === 'tournament' ? tournamentItems : tierlistItems;
      if (current.some((i) => i.anilistId === result.anilistId)) return false;
      const item: PoolItem = {
        uid: `anilist-${result.anilistId}`,
        anilistId: result.anilistId,
        titleRomaji: result.titleRomaji,
        titleEnglish: result.titleEnglish,
        coverImage: result.coverImage,
        seasonInfo: { season: result.season, seasonYear: result.seasonYear, label: seasonLabel(result) },
        opening: null,
        ending: null,
        note: '',
        source: 'anilist',
      };
      if (kind === 'tournament') setTournamentItems((prev) => [...prev, item]);
      else setTierlistItems((prev) => [...prev, item]);
      return true;
    },
    [tournamentItems, tierlistItems],
  );

  const removeFromPool = useCallback((kind: PoolKind, uid: string) => {
    if (kind === 'tournament') setTournamentItems((prev) => prev.filter((i) => i.uid !== uid));
    else setTierlistItems((prev) => prev.filter((i) => i.uid !== uid));
  }, []);

  const updateItem = useCallback<PoolApi['updateItem']>((kind, uid, patch) => {
    const updater = (prev: PoolItem[]): PoolItem[] =>
      prev.map((i) => (i.uid === uid ? { ...i, ...patch } : i));
    if (kind === 'tournament') setTournamentItems(updater);
    else setTierlistItems(updater);
  }, []);

  const restorePreset = useCallback((kind: PoolKind) => {
    if (kind === 'tournament') setTournamentItems([...presetsRef.current.tournament]);
    else setTierlistItems([...presetsRef.current.tierlist]);
  }, []);

  const replaceItems = useCallback((kind: PoolKind, next: readonly PoolItem[]) => {
    if (kind === 'tournament') setTournamentItems([...next]);
    else setTierlistItems([...next]);
  }, []);

  const hasInPool = useCallback(
    (kind: PoolKind, anilistId: number) =>
      (kind === 'tournament' ? tournamentItems : tierlistItems).some(
        (i) => i.anilistId === anilistId,
      ),
    [tournamentItems, tierlistItems],
  );

  const api = useMemo<PoolApi>(
    () => ({
      tournamentItems,
      tierlistItems,
      presetFor: (kind) => presetsRef.current[kind],
      addToPool,
      removeFromPool,
      updateItem,
      restorePreset,
      replaceItems,
      hasInPool,
    }),
    [tournamentItems, tierlistItems, addToPool, removeFromPool, updateItem, restorePreset, replaceItems, hasInPool],
  );

  return <PoolContext.Provider value={api}>{children}</PoolContext.Provider>;
}

export function usePool(): PoolApi {
  const ctx = useContext(PoolContext);
  if (!ctx) throw new Error('usePool debe usarse dentro de <PoolProvider>.');
  return ctx;
}
