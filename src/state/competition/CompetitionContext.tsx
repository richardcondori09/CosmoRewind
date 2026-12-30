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
import type { RealAnime } from '@/domain/animes/anime';
import type { PoolItem } from '@/domain/animes/pool';
import {
  DEFAULT_TIERS,
  MAX_TIERS,
  TIER_PALETTE,
  type CategoryId,
  type CompetitionItem,
  type ICategoryRegistry,
  type TierAssignments,
  type TierDefinition,
  type TierId,
} from '@/domain/animes/competition';
import {
  createBracket,
  createFixedBracket,
  getChampion,
  pickWinner,
  type Bracket,
} from '@/domain/brackets/bracket';
import {
  anisongToCompetitionItem,
  type AnisongEntry,
} from '@/data/anisongs';
import { usePool } from '@/state/pool/PoolContext';
import { parsePoolShareFromHash } from '@/lib/sharePool';

export interface CompetitionApi {
  tournamentCategory: CategoryId;
  setTournamentCategory: (id: CategoryId) => void;
  /** La tierlist es SOLO de animes (categoría fija 'anime', pool propio). */
  tierItems: readonly CompetitionItem[];
  strategies: ReturnType<ICategoryRegistry['list']>;

  itemsFor: (categoryId: CategoryId) => readonly CompetitionItem[];
  /** null si el pool tiene < 2 ítems (sin duelo posible). */
  getBracket: (categoryId: CategoryId) => Bracket | null;
  pickTournamentWinner: (categoryId: CategoryId, matchId: string, itemId: string) => void;
  reshuffleTournament: (categoryId: CategoryId) => void;
  getChampion: (categoryId: CategoryId) => CompetitionItem | null;

  /** Tiers vivos (renombrables, máx. MAX_TIERS), persistidos. */
  tiers: readonly TierDefinition[];
  renameTier: (tierId: TierId, label: string) => void;
  addTier: () => void;
  removeTier: (tierId: TierId) => void;

  getTierAssignments: (categoryId: CategoryId) => TierAssignments;
  assignTier: (categoryId: CategoryId, itemId: string, tierId: TierId | null) => void;
  resetTierlist: (categoryId: CategoryId) => void;

  /** Brackets mundial de anisongs (solo preset base, tamaño exacto). */
  anisongSize: Record<'opening' | 'ending', 16 | 32>;
  setAnisongSize: (kind: 'opening' | 'ending', size: 16 | 32) => void;
  getAnisongBracket: (kind: 'opening' | 'ending') => Bracket | null;
  getAnisongExcluded: (kind: 'opening' | 'ending') => readonly CompetitionItem[];
  getAnisongChampion: (kind: 'opening' | 'ending') => CompetitionItem | null;
  pickAnisongWinner: (kind: 'opening' | 'ending', matchId: string, itemId: string) => void;
  reshuffleAnisong: (kind: 'opening' | 'ending') => void;
  anisongItemFor: (kind: 'opening' | 'ending', itemId: string) => CompetitionItem | null;
}

const CompetitionContext = createContext<CompetitionApi | null>(null);
const TIERS_KEY = 'cosmorewind:tiers:v1';

function poolToRealAnime(item: PoolItem): RealAnime {
  return {
    id: item.anilistId ?? 0,
    titleRomaji: item.titleRomaji,
    titleEnglish: item.titleEnglish,
    coverImage: item.coverImage,
    seasonInfo: item.seasonInfo,
    opening: item.opening,
    ending: item.ending,
    placeholder: false,
  };
}

function loadInitialTiers(): TierDefinition[] {
  // Un enlace compartido (#pool=) puede traer tiers renombrados/extra.
  const shared = parsePoolShareFromHash(window.location.hash);
  if (shared?.tiers.length) {
    const restored = shared.tiers.slice(0, MAX_TIERS).flatMap((saved, i) => {
      const base = TIER_PALETTE[i % TIER_PALETTE.length];
      return base ? [{ ...base, id: saved.id, label: saved.label }] : [];
    });
    if (restored.length) return restored;
  }
  try {
    const raw = localStorage.getItem(TIERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as TierDefinition[];
      if (Array.isArray(parsed) && parsed.length >= 1 && parsed.length <= MAX_TIERS) {
        return parsed
          .filter((t) => typeof t?.id === 'string' && typeof t?.label === 'string')
          .map((t, i) => ({ ...(TIER_PALETTE[i % TIER_PALETTE.length] as TierDefinition), ...t }));
      }
    }
  } catch {
    /* sin persistencia: preset por defecto */
  }
  return [...DEFAULT_TIERS];
}

/**
 * Store de torneo + tierlist alimentado por el POOL activo (usePool).
 * Al cambiar el pool (ids) reconstruye brackets y poda asignaciones
 * huérfanas; los tiers son editables (máx. 8) y persisten en localStorage.
 */
export function CompetitionProvider({
  children,
  categoryRegistry,
  anisongEntries = [],
  animeTitles = {},
}: {
  children: ReactNode;
  categoryRegistry: ICategoryRegistry;
  anisongEntries?: readonly AnisongEntry[];
  animeTitles?: Readonly<Record<number, string>>;
}) {
  const { tournamentItems: poolItems, tierlistItems } = usePool();
  const [tournamentCategory, setTournamentCategory] = useState<CategoryId>('anime');
  const [tiers, setTiers] = useState<TierDefinition[]>(loadInitialTiers);

  const itemsByCategory = useMemo(() => {
    const map = new Map<CategoryId, readonly CompetitionItem[]>();
    const poolAsAnime = poolItems.map(poolToRealAnime);
    for (const strategy of categoryRegistry.list()) {
      map.set(strategy.id, poolAsAnime.map((anime) => strategy.toItem(anime)));
    }
    return map;
  }, [poolItems, categoryRegistry]);

  // Tierlist: solo animes, desde su PROPIO pool (independiente del torneo).
  const tierItems = useMemo<readonly CompetitionItem[]>(() => {
    const animeStrategy = categoryRegistry
      .list()
      .find((s) => s.id === 'anime');
    if (!animeStrategy) return [];
    return tierlistItems.map(poolToRealAnime).map((anime) => animeStrategy.toItem(anime));
  }, [tierlistItems, categoryRegistry]);

  const poolSignature = useMemo(
    () => poolItems.map((i) => i.uid).join('|'),
    [poolItems],
  );
  const tierlistSignature = useMemo(
    () => tierlistItems.map((i) => i.uid).join('|'),
    [tierlistItems],
  );

  const buildAllBrackets = useCallback((): Record<CategoryId, Bracket | null> => {
    const init = { anime: null, opening: null, ending: null } as Record<CategoryId, Bracket | null>;
    for (const [id, items] of itemsByCategory) {
      init[id] = items.length >= 2 ? createBracket(items) : null;
    }
    return init;
  }, [itemsByCategory]);

  const [brackets, setBrackets] = useState<Record<CategoryId, Bracket | null>>(buildAllBrackets);
  const [tierAssignments, setTierAssignments] = useState<Record<CategoryId, TierAssignments>>({
    anime: {},
    opening: {},
    ending: {},
  });

  // Brackets mundial de openings/endings: SOLO preset base (no el pool).
  const anisongItemsByKind = useMemo(() => {
    const byKind = {
      opening: anisongEntries
        .filter((e) => e.kind === 'opening')
        .map((e) => anisongToCompetitionItem(e, animeTitles)),
      ending: anisongEntries
        .filter((e) => e.kind === 'ending')
        .map((e) => anisongToCompetitionItem(e, animeTitles)),
    } as Record<'opening' | 'ending', CompetitionItem[]>;
    return byKind;
  }, [anisongEntries, animeTitles]);

  const [anisongSizes, setAnisongSizes] = useState<Record<'opening' | 'ending', 16 | 32>>({
    opening: 32,
    ending: 32,
  });

  const buildAnisongState = useCallback(() => {
    const build = (kind: 'opening' | 'ending', size: 16 | 32 = 32) => {
      const items = anisongItemsByKind[kind];
      return items.length >= 2 ? createFixedBracket(items, size) : null;
    };
    return { opening: build('opening'), ending: build('ending') };
  }, [anisongItemsByKind]);

  const [anisongState, setAnisongState] = useState(buildAnisongState);

  const setAnisongSize = useCallback(
    (kind: 'opening' | 'ending', size: 16 | 32): void => {
      setAnisongSizes((prev) => ({ ...prev, [kind]: size }));
      setAnisongState((prev) => {
        const items = anisongItemsByKind[kind];
        return {
          ...prev,
          [kind]: items.length >= 2 ? createFixedBracket(items, size) : null,
        };
      });
    },
    [anisongItemsByKind],
  );

  // Sincronía pools → torneos/tierlist (independientes entre sí):
  // torneo cambia → brackets nuevos; tierlist cambia → poda sin huérfanos.
  const lastTournamentSignature = useRef(poolSignature);
  useEffect(() => {
    if (lastTournamentSignature.current === poolSignature) return;
    lastTournamentSignature.current = poolSignature;
    setBrackets(buildAllBrackets());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [poolSignature]);

  const lastTierlistSignature = useRef(tierlistSignature);
  useEffect(() => {
    if (lastTierlistSignature.current === tierlistSignature) return;
    lastTierlistSignature.current = tierlistSignature;
    const validIds = new Set(tierItems.map((i) => i.id));
    const validTiers = new Set(tiers.map((t) => t.id));
    setTierAssignments((prev) => ({
      ...prev,
      anime: Object.fromEntries(
        Object.entries(prev.anime).filter(
          ([itemId, tierId]) =>
            validIds.has(itemId) && typeof tierId === 'string' && validTiers.has(tierId),
        ),
      ),
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tierlistSignature]);

  useEffect(() => {
    try {
      localStorage.setItem(TIERS_KEY, JSON.stringify(tiers));
    } catch {
      /* sin persistencia disponible */
    }
  }, [tiers]);

  const getItems = useCallback(
    (categoryId: CategoryId): readonly CompetitionItem[] =>
      itemsByCategory.get(categoryId) ?? [],
    [itemsByCategory],
  );

  const renameTier = useCallback((tierId: TierId, label: string) => {
    const clean = label.trim().slice(0, 24);
    if (!clean) return;
    setTiers((prev) => prev.map((t) => (t.id === tierId ? { ...t, label: clean } : t)));
  }, []);

  const addTier = useCallback(() => {
    setTiers((prev) => {
      if (prev.length >= MAX_TIERS) return prev;
      const style = TIER_PALETTE[prev.length % TIER_PALETTE.length] as TierDefinition;
      return [...prev, { ...style, id: `tier-${Date.now().toString(36)}`, label: `TIER ${prev.length + 1}` }];
    });
  }, []);

  const removeTier = useCallback((tierId: TierId) => {
    setTiers((prev) => (prev.length <= 1 ? prev : prev.filter((t) => t.id !== tierId)));
    setTierAssignments((prev) => {
      const next = { ...prev };
      (Object.keys(next) as CategoryId[]).forEach((cat) => {
        next[cat] = Object.fromEntries(
          Object.entries(next[cat]).filter(([, t]) => t !== tierId),
        );
      });
      return next;
    });
  }, []);

  const api = useMemo<CompetitionApi>(
    () => ({
      tournamentCategory,
      setTournamentCategory,
      tierItems,
      strategies: categoryRegistry.list(),
      itemsFor: getItems,
      getBracket: (categoryId) => brackets[categoryId],
      pickTournamentWinner: (categoryId, matchId, itemId) =>
        setBrackets((prev) => {
          const bracket = prev[categoryId];
          return bracket ? { ...prev, [categoryId]: pickWinner(bracket, matchId, itemId) } : prev;
        }),
      reshuffleTournament: (categoryId) =>
        setBrackets((prev) => {
          const items = getItems(categoryId);
          return { ...prev, [categoryId]: items.length >= 2 ? createBracket(items) : null };
        }),
      getChampion: (categoryId) => {
        const bracket = brackets[categoryId];
        return bracket ? getChampion(bracket) : null;
      },
      tiers,
      renameTier,
      addTier,
      removeTier,
      getTierAssignments: (categoryId) => tierAssignments[categoryId],
      assignTier: (categoryId, itemId, tierId) =>
        setTierAssignments((prev) => {
          const next = { ...prev[categoryId] };
          if (tierId) next[itemId] = tierId;
          else delete next[itemId];
          return { ...prev, [categoryId]: next };
        }),
      resetTierlist: (categoryId) =>
        setTierAssignments((prev) => ({ ...prev, [categoryId]: {} })),
      anisongSize: anisongSizes,
      setAnisongSize,
      getAnisongBracket: (kind) => anisongState[kind]?.bracket ?? null,
      getAnisongExcluded: (kind) => anisongState[kind]?.excluded ?? [],
      getAnisongChampion: (kind) => {
        const bracket = anisongState[kind]?.bracket;
        return bracket ? getChampion(bracket) : null;
      },
      pickAnisongWinner: (kind, matchId, itemId) =>
        setAnisongState((prev) => {
          const current = prev[kind];
          return current
            ? { ...prev, [kind]: { ...current, bracket: pickWinner(current.bracket, matchId, itemId) } }
            : prev;
        }),
      reshuffleAnisong: (kind) =>
        setAnisongState((prev) => {
          const items = anisongItemsByKind[kind];
          return {
            ...prev,
            [kind]: items.length >= 2 ? createFixedBracket(items, anisongSizes[kind]) : null,
          };
        }),
      anisongItemFor: (kind, itemId) =>
        anisongItemsByKind[kind].find((i) => i.id === itemId) ?? null,
    }),
    [
      tournamentCategory,
      tierItems,
      brackets,
      tierAssignments,
      getItems,
      tiers,
      renameTier,
      addTier,
      removeTier,
      categoryRegistry,
      anisongState,
      anisongItemsByKind,
      anisongSizes,
      setAnisongSize,
    ],
  );

  return <CompetitionContext.Provider value={api}>{children}</CompetitionContext.Provider>;
}

export function useCompetition(): CompetitionApi {
  const ctx = useContext(CompetitionContext);
  if (!ctx) throw new Error('useCompetition debe usarse dentro de <CompetitionProvider>.');
  return ctx;
}
