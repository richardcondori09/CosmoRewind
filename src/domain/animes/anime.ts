/**
 * Dominio del catálogo de animes — modelo generado una vez en local
 * (scripts/fetch-anilist.mjs → src/data/animes.json). NUNCA se llama a
 * AniList en runtime: la UI consume este tipo contra el JSON estático.
 */
export interface SeasonInfo {
  /** Estación de emisión en AniList: SPRING | SUMMER | FALL | WINTER (o null). */
  season: string | null;
  seasonYear: number | null;
  /** Etiqueta editorial, ej. "Season 1" o "Seasons 1 & 2". */
  label: string;
}

/** Campos comunes a entradas reales y placeholders TBD. */
interface AnimeEntryBase {
  /** Slots de opening/ending: se rellenan a mano; null = pendiente. */
  opening: string | null;
  ending: string | null;
}

/**
 * Nombres clave cortos por AniList id para títulos exageradamente largos
 * (Re:Zero, 100 Girlfriends…). Se usan en brackets/cards para que el texto
 * respire; el título completo sigue en el catálogo.
 */
export const SHORT_ANIME_TITLES: Readonly<Record<number, string>> = {
  21355: 'Re:Zero',
  162694: '100 Girlfriends',
  108465: 'Mushoku Tensei',
  125206: 'Tsukimichi',
  162804: 'Roshidere',
  150672: 'Oshi no Ko',
  130298: 'Eminence in Shadow',
  103572: 'Quintessential Quintuplets',
  181444: 'Kaoru Hana',
};

/** Nombre corto reconocible (o título inglés/romaji si no hay clave). */
export function shortAnimeTitle(anime: Pick<RealAnime, 'id' | 'titleEnglish' | 'titleRomaji'>): string {
  return SHORT_ANIME_TITLES[anime.id] ?? anime.titleEnglish ?? anime.titleRomaji;
}

/** Anime real resuelto desde AniList (id y títulos garantizados). */
export interface RealAnime extends AnimeEntryBase {
  id: number;
  titleRomaji: string;
  titleEnglish: string | null;
  coverImage: string | null;
  seasonInfo: SeasonInfo;
  placeholder: false;
}

/** Hueco TBD (2 al final del array): el streamer puede completar dos títulos más. */
export interface PlaceholderAnime extends AnimeEntryBase {
  id: null;
  titleRomaji: 'TBD';
  titleEnglish: 'TBD';
  coverImage: null;
  seasonInfo: null;
  placeholder: true;
}

export type AnimeEntry = RealAnime | PlaceholderAnime;

/** Type guard: filtra los TBD sin romper el resto del catálogo. */
export function isRealAnime(entry: AnimeEntry): entry is RealAnime {
  return entry.placeholder === false;
}

/** Puerto: mismo patrón que el recorrido (IMilestoneRepository). */
export interface IAnimeRepository {
  getAll(): readonly AnimeEntry[];
  /** Solo animes reales (sin TBD), listo para renderizar. */
  getReal(): readonly RealAnime[];
}
