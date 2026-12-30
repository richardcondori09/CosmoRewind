/**
 * Dominio del recorrido (RewindTimeline) — modelo + puerto de repositorio.
 * `src/data/milestones.ts` (generado) es la fuente de datos; la UI solo
 * conoce este puerto (DIP), nunca el origen de las URLs.
 */
export interface Milestone {
  /** Slug estable derivado del nombre de archivo, ej. "boticaria". */
  id: string;
  /** Posición en el recorrido, 1-based según el orden de rutas.txt. */
  index: number;
  /** Título de la línea en rutas.txt, sin el sufijo " CLIP". */
  title: string;
  /** Etiqueta tipo timestamp VHS, ej. "PLAY ▸ 00:12". */
  label: string;
  /** URL firmada del clip (puede caducar: la UI debe tolerarlo). */
  videoUrl: string;
  /** Poster opcional; "" cuando la fuente no aporta ninguno. */
  posterUrl: string;
  /** Comentario editorial lateral sobre el momento vivido en el canal. */
  comment?: string;
}

/** Puerto: la timeline pide hitos sin saber de dónde salen. */
export interface IMilestoneRepository {
  getAll(): readonly Milestone[];
}
