import { shortAnimeTitle, type RealAnime } from '@/domain/animes/anime';
import type {
  CategoryId,
  CompetitionItem,
  ICategoryRegistry,
  ICategoryStrategy,
} from '@/domain/animes/competition';

/**
 * Adaptadores por categoría sobre el MISMO catálogo estático (animes.json).
 * Opening/Ending usan los slots `opening`/`ending` del JSON cuando existan;
 * mientras estén a null, representan al anime (título + portada) con su etiqueta.
 */
const displayTitle = (anime: RealAnime): string => shortAnimeTitle(anime);

const animeStrategy: ICategoryStrategy = {
  id: 'anime',
  label: 'Anime del Año',
  blurb: 'La serie completa, tal cual.',
  toItem: (anime): CompetitionItem => ({
    id: `anime-${anime.id}`,
    categoryId: 'anime',
    title: displayTitle(anime),
    subtitle: '', // sin número de temporada en las cards (decisión de diseño)
    imageUrl: anime.coverImage,
    animeId: anime.id,
  }),
};

const openingStrategy: ICategoryStrategy = {
  id: 'opening',
  label: 'Opening del Año',
  blurb: 'El mejor arranque de la temporada.',
  toItem: (anime): CompetitionItem => ({
    id: `opening-${anime.id}`,
    categoryId: 'opening',
    title: anime.opening ?? displayTitle(anime),
    subtitle: `Opening · ${displayTitle(anime)}`,
    imageUrl: anime.coverImage,
    animeId: anime.id,
  }),
};

const endingStrategy: ICategoryStrategy = {
  id: 'ending',
  label: 'Ending del Año',
  blurb: 'El mejor cierre para despedir el episodio.',
  toItem: (anime): CompetitionItem => ({
    id: `ending-${anime.id}`,
    categoryId: 'ending',
    title: anime.ending ?? displayTitle(anime),
    subtitle: `Ending · ${displayTitle(anime)}`,
    imageUrl: anime.coverImage,
    animeId: anime.id,
  }),
};

const STRATEGIES: readonly ICategoryStrategy[] = [animeStrategy, openingStrategy, endingStrategy];

export class StaticCategoryRegistry implements ICategoryRegistry {
  list(): readonly ICategoryStrategy[] {
    return STRATEGIES;
  }

  get(id: CategoryId): ICategoryStrategy {
    const strategy = STRATEGIES.find((s) => s.id === id);
    if (!strategy) throw new Error(`Categoría desconocida: ${id}`);
    return strategy;
  }
}
