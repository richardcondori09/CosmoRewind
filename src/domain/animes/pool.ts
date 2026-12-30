import type { RealAnime, SeasonInfo } from './anime';

/**
 * Item del pool activo del visitante. Es un RealAnime más metadatos editables
 * (opening/ending/nota) y origen: preset COSMOKING o búsqueda AniList en cliente.
 * Vive en localStorage (sin backend); el pool es la fuente de torneo + tierlist.
 */
export interface PoolItem {
  /** Clave estable local: `anilist-<id>` (los del preset también traen AniList id). */
  uid: string;
  anilistId: number | null;
  titleRomaji: string;
  titleEnglish: string | null;
  coverImage: string | null;
  seasonInfo: SeasonInfo;
  /** Metadatos editables por el usuario. */
  opening: string | null;
  ending: string | null;
  note: string;
  source: 'preset' | 'anilist';
}

/** Título visible preferente (inglés si existe, si no romaji). */
export function poolDisplayTitle(item: PoolItem): string {
  return item.titleEnglish ?? item.titleRomaji;
}

/** Convierte una entrada del preset (animes.json) a item de pool. */
export function presetToPoolItem(anime: RealAnime): PoolItem {
  return {
    uid: `anilist-${anime.id}`,
    anilistId: anime.id,
    titleRomaji: anime.titleRomaji,
    titleEnglish: anime.titleEnglish,
    coverImage: anime.coverImage,
    seasonInfo: anime.seasonInfo,
    opening: anime.opening,
    ending: anime.ending,
    note: '',
    source: 'preset',
  };
}

/** Puerto del pool: lectura/escritura + persistencia (localStorage). */
export interface IPoolStore {
  load(): PoolItem[] | null;
  save(items: readonly PoolItem[]): void;
}
