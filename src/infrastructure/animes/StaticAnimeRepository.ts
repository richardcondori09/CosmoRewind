import type { AnimeEntry, IAnimeRepository, RealAnime } from '@/domain/animes/anime';
import { ANIME_CATALOG, REAL_ANIMES } from '@/data/animes';

/** Adaptador sobre el catálogo estático generado (sin red en runtime). */
export class StaticAnimeRepository implements IAnimeRepository {
  getAll(): readonly AnimeEntry[] {
    return ANIME_CATALOG;
  }

  getReal(): readonly RealAnime[] {
    return REAL_ANIMES;
  }
}
