import catalog from './animes.json';
import {
  isRealAnime,
  type AnimeEntry,
  type RealAnime,
} from '@/domain/animes/anime';

/**
 * Catálogo tipado sobre `animes.json` (generado por scripts/fetch-anilist.mjs).
 * Preset por defecto: los 18 animes exactos, sin slots TBD. El pool del
 * visitante (localStorage) parte de este preset pero puede divergir.
 */
// El import de JSON ensancha los literales (placeholder: boolean); el esquema
// lo garantiza el generador (scripts/fetch-anilist.mjs), aquí solo se acota.
export const ANIME_CATALOG: readonly AnimeEntry[] = catalog as unknown as readonly AnimeEntry[];

export const REAL_ANIMES: readonly RealAnime[] = ANIME_CATALOG.filter(isRealAnime);

export const PLACEHOLDER_ANIMES: readonly AnimeEntry[] = ANIME_CATALOG.filter(
  (entry) => entry.placeholder,
);
