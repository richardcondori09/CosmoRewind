import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Download,
  RotateCcw,
  Search,
  Trash2,
  TriangleAlert,
  Upload,
} from 'lucide-react';
import { poolDisplayTitle, type PoolItem } from '@/domain/animes/pool';
import { usePool } from '@/state/pool/PoolContext';
import {
  AniListClient,
  AniListClientError,
  type AniListSearchResult,
} from '@/services/anilistClient';
import { cn } from '@/lib/cn';
import { Button } from '@/components/ui/Button';

interface PoolExportFile {
  app: 'cosmorewind-pool';
  version: 1;
  items: PoolItem[];
}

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

function normalizePoolItem(raw: PoolItem): PoolItem {
  return {
    uid: raw.uid,
    anilistId: typeof raw.anilistId === 'number' ? raw.anilistId : null,
    titleRomaji: raw.titleRomaji,
    titleEnglish: typeof raw.titleEnglish === 'string' ? raw.titleEnglish : null,
    coverImage: typeof raw.coverImage === 'string' ? raw.coverImage : null,
    seasonInfo: {
      season: typeof raw.seasonInfo.season === 'string' ? raw.seasonInfo.season : null,
      seasonYear: typeof raw.seasonInfo.seasonYear === 'number' ? raw.seasonInfo.seasonYear : null,
      label: typeof raw.seasonInfo.label === 'string' ? raw.seasonInfo.label : '',
    },
    opening: typeof raw.opening === 'string' ? raw.opening : null,
    ending: typeof raw.ending === 'string' ? raw.ending : null,
    note: typeof raw.note === 'string' ? raw.note : '',
    source: raw.source === 'preset' ? 'preset' : 'anilist',
  };
}

/**
 * Editor del pool (se abre desde el Torneo; no ocupa la página principal).
 * Buscador AniList con debounce + caché, alta/baja inmediata, restaurar
 * preset e importar/exportar el pool como JSON. Persiste en localStorage
 * vía PoolContext; torneo y tierlist reaccionan al instante.
 */
export function PoolManager({
  anilistClient = new AniListClient(),
  poolKind = 'tournament',
}: {
  anilistClient?: AniListClient;
  /** Pool independiente a editar: el del torneo o el de la tierlist. */
  poolKind?: 'tournament' | 'tierlist';
}) {
  const pool = usePool();
  const items = poolKind === 'tournament' ? pool.tournamentItems : pool.tierlistItems;
  const addFromAniList = (r: AniListSearchResult): boolean => pool.addToPool(poolKind, r);
  const removeItem = (uid: string): void => pool.removeFromPool(poolKind, uid);
  const restorePreset = (): void => pool.restorePreset(poolKind);
  const hasAniListId = (id: number): boolean => pool.hasInPool(poolKind, id);
  const replaceItems = (next: readonly PoolItem[]): void => pool.replaceItems(poolKind, next);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<AniListSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const debounceRef = useRef<number | null>(null);
  const requestRef = useRef(0);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      setSearchError(null);
      setSearching(false);
      return;
    }
    setSearching(true);
    debounceRef.current = window.setTimeout(() => {
      const requestId = ++requestRef.current;
      anilistClient
        .search(q)
        .then((found) => {
          if (requestRef.current !== requestId) return;
          setResults(found);
          setSearchError(null);
        })
        .catch((err: unknown) => {
          if (requestRef.current !== requestId) return;
          setResults([]);
          setSearchError(
            err instanceof AniListClientError
              ? err.message
              : 'No se pudo buscar en AniList. Inténtalo de nuevo.',
          );
        })
        .finally(() => {
          if (requestRef.current === requestId) setSearching(false);
        });
    }, 450);
    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
    };
  }, [query, anilistClient]);

  const exportPool = (): void => {
    const payload: PoolExportFile = { app: 'cosmorewind-pool', version: 1, items: [...items] };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'cosmoking-pool.json';
    link.click();
    URL.revokeObjectURL(url);
    setFeedback('Pool exportado como JSON.');
  };

  const importPool = async (file: File): Promise<void> => {
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      const rawItems = Array.isArray(parsed)
        ? parsed
        : (parsed as { items?: unknown })?.items;
      if (!Array.isArray(rawItems) || !rawItems.every(isPoolItem)) {
        throw new Error('formato');
      }
      replaceItems(rawItems.map(normalizePoolItem));
      setFeedback(`Pool importado: ${rawItems.length} animes.`);
    } catch {
      setFeedback('Archivo no válido: se esperaba un JSON exportado desde CosmoRewind.');
    }
  };

  const headerCount = useMemo(() => items.length, [items]);

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="font-display text-2xl font-bold text-pearl-100">
            Edición de pool · {poolKind === 'tournament' ? 'Torneo' : 'Tierlist'}
          </h3>
          <p className="mt-1 max-w-xl text-sm text-pearl-400">
            Añade o quita animes de esta selección.
          </p>
        </div>
        <span className="rounded-full border border-white/[0.1] px-3 py-1.5 font-mono text-[11px] tracking-[0.2em] text-pearl-400 uppercase">
          {headerCount} en el pool
        </span>
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        <Button variant="ghost" onClick={restorePreset}>
          <RotateCcw className="h-4 w-4" aria-hidden /> Restaurar
        </Button>
        <Button variant="ghost" onClick={exportPool}>
          <Download className="h-4 w-4" aria-hidden /> Exportar pool (.json)
        </Button>
        <Button variant="ghost" onClick={() => fileRef.current?.click()}>
          <Upload className="h-4 w-4" aria-hidden /> Importar pool
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          aria-label="Importar pool desde archivo JSON"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void importPool(file);
            e.target.value = '';
          }}
        />
      </div>
      {feedback && (
        <p role="status" className="mt-3 flex items-center gap-2 text-sm text-turq-300">
          <Check className="h-4 w-4 shrink-0" aria-hidden /> {feedback}
        </p>
      )}

      {/* Buscador AniList */}
      <div className="mt-8">
        <label htmlFor="pool-search" className="sr-only">
          Buscar anime en AniList
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-pearl-400" aria-hidden />
          <input
            id="pool-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Busca en AniList… ej. «Frieren» o «Vinland Saga»"
            className="w-full rounded-full border border-white/[0.1] bg-matte-900 py-3.5 pr-5 pl-12 text-base text-pearl-100 placeholder:text-pearl-400/60 focus:border-turq-400/60 focus:ring-2 focus:ring-turq-400/40 focus:outline-none"
          />
        </div>
        <p className="mt-2 text-center font-mono text-[10px] tracking-[0.2em] text-pearl-400/70 uppercase" aria-live="polite">
          {searching ? 'Buscando en AniList…' : 'La búsqueda corre solo al escribir (caché 24 h)'}
        </p>
        {searchError && (
          <p role="alert" className="mt-3 flex items-center justify-center gap-2 text-center text-sm text-lav-300">
            <TriangleAlert className="h-4 w-4 shrink-0" aria-hidden /> {searchError}
          </p>
        )}

        {results.length > 0 && (
          <ul className="mt-5 grid grid-cols-2 gap-3 min-[480px]:grid-cols-3 sm:grid-cols-4">
            {results.map((result) => {
              const inPool = hasAniListId(result.anilistId);
              return (
                <li
                  key={result.anilistId}
                  className="overflow-hidden rounded-xl border border-white/[0.08] bg-matte-900"
                >
                  <span className="block aspect-[3/4] bg-night-800">
                    {result.coverImage ? (
                      <img src={result.coverImage} alt="" loading="lazy" className="h-full w-full object-cover object-top" />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center font-display text-3xl font-bold text-white/15">
                        {result.titleRomaji.charAt(0)}
                      </span>
                    )}
                  </span>
                  <span className="block px-3 pt-2.5">
                    <span className="block text-sm leading-snug font-semibold break-words text-pearl-100">
                      {result.titleEnglish ?? result.titleRomaji}
                    </span>
                    <span className="mt-0.5 block text-[11px] leading-snug break-words text-pearl-400">
                      {result.titleRomaji}
                    </span>
                  </span>
                  <span className="block px-3 pt-2 pb-3">
                    <Button
                      className="w-full px-3 py-2 text-xs"
                      variant={inPool ? 'ghost' : 'primary'}
                      disabled={inPool}
                      onClick={() => {
                        if (addFromAniList(result)) setFeedback('Añadido al pool.');
                      }}
                    >
                      {inPool ? 'En tu pool' : 'Añadir al pool'}
                    </Button>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Pool activo */}
      <div className="mt-10">
        {items.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-white/[0.12] bg-matte-950/60 px-6 py-10 text-center text-sm text-pearl-400">
            Tu pool está vacío. Busca arriba o pulsa Restaurar ({pool.presetFor(poolKind).length} animes).
          </p>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-6">
            {items.map((item) => (
              <PoolCard key={item.uid} item={item} onRemove={() => removeItem(item.uid)} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function PoolCard({ item, onRemove }: { item: PoolItem; onRemove: () => void }) {
  return (
    <li className="flex flex-col overflow-hidden rounded-xl border border-white/[0.08] bg-matte-900">
      <span className="relative block aspect-[3/4] bg-night-800">
        {item.coverImage ? (
          <img src={item.coverImage} alt="" loading="lazy" className="h-full w-full object-cover object-top" />
        ) : (
          <span className="flex h-full w-full items-center justify-center font-display text-3xl font-bold text-white/15">
            {item.titleRomaji.charAt(0)}
          </span>
        )}
        <span
          className={cn(
            'absolute top-2 right-2 rounded px-1.5 py-0.5 font-mono text-[9px] tracking-widest uppercase',
            item.source === 'preset' ? 'bg-black/60 text-lav-300' : 'bg-turq-400/80 text-night-950',
          )}
        >
          {item.source === 'preset' ? 'Preset' : 'AniList'}
        </span>
      </span>

      <span className="flex flex-1 flex-col px-3 py-3">
        <span className="block text-sm leading-snug font-semibold break-words text-pearl-100">
          {poolDisplayTitle(item)}
        </span>
        {item.opening && (
          <span className="mt-1 block text-[11px] leading-snug break-words text-turq-300">
            OP · {item.opening}
          </span>
        )}
        {item.ending && (
          <span className="block text-[11px] leading-snug break-words text-lav-300">
            ED · {item.ending}
          </span>
        )}
        {item.note && (
          <span className="mt-1 block text-[11px] leading-snug break-words text-pearl-400 italic">“{item.note}”</span>
        )}
        <span className="mt-auto pt-3">
          <Button
            variant="ghost"
            className="w-full px-2 py-1.5 text-xs"
            onClick={onRemove}
            aria-label={`Quitar ${poolDisplayTitle(item)} del pool`}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden /> Quitar
          </Button>
        </span>
      </span>
    </li>
  );
}
