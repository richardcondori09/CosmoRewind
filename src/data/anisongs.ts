import catalog from './anisongs.json';
import { SHORT_ANIME_TITLES } from '@/domain/animes/anime';
import type { CompetitionItem } from '@/domain/animes/competition';

/**
 * Anisongs del canal (openings/endings) — SOLO los 18 animes base del preset.
 * Cada entrada es editable a mano en `src/data/anisongs.json`: añade filas
 * OP 2, OP 3… cuando existan y pega el enlace de YouTube en `youtubeUrl`
 * (también vale el título de la canción en `songTitle`). Las entradas sin
 * enlace se muestran como "pendiente" en el reproductor del duelo.
 */
export interface AnisongEntry {
  /** Estable: "<animeId>-opening-1". */
  id: string;
  animeId: number;
  animeTitle: string;
  kind: 'opening' | 'ending';
  /** Etiqueta corta del duelo: "OP 2", "ED 1"… */
  label: string;
  songTitle: string | null;
  youtubeUrl: string | null;
}

export const ANISONG_ENTRIES: readonly AnisongEntry[] =
  catalog as unknown as readonly AnisongEntry[];

/** Extrae el id de vídeo de cualquier URL de YouTube conocida (o null). */
export function youtubeVideoId(url: string | null): string | null {
  if (!url) return null;
  const match =
    /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,})/.exec(url);
  return match ? match[1] : null;
}

/** Convierte una entrada a contendiente del bracket mundial. */
export function anisongToCompetitionItem(
  entry: AnisongEntry,
  animeTitles: Readonly<Record<number, string>>,
): CompetitionItem {
  const animeTitle =
    SHORT_ANIME_TITLES[entry.animeId] ?? animeTitles[entry.animeId] ?? entry.animeTitle;
  return {
    id: `anisong-${entry.id}`,
    categoryId: entry.kind,
    // Título principal = anime; subtítulo = "OP 2" (+ canción si se cita).
    title: animeTitle,
    subtitle: entry.songTitle ? `${entry.label} · ${entry.songTitle}` : entry.label,
    imageUrl: null,
    animeId: entry.animeId,
  };
}
