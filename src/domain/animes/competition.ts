import type { RealAnime } from './anime';

/** Categorías votables del canal. */
export type CategoryId = 'anime' | 'opening' | 'ending';

/** Fila de la tierlist (sin clasificar = ausencia en el mapa). Id libre: el usuario crea/renombra tiers (máx. 8). */
export type TierId = string;

export interface TierDefinition {
  id: TierId;
  label: string;
  /** Color hex sólido (también para el PNG exportado). */
  hex: string;
  rowClass: string;
  labelClass: string;
}

const tier = (
  id: string,
  label: string,
  hex: string,
  rowClass: string,
  labelClass: string,
): TierDefinition => ({ id, label, hex, rowClass, labelClass });

/** Paleta de estilos para los 8 tiers posibles (los 5 primeros = preset). */
export const TIER_PALETTE: readonly TierDefinition[] = [
  tier('goat', 'GOAT', '#2EC4B6', 'border-turq-400/50 bg-turq-400/[0.08]', 'text-turq-300'),
  tier('muy-bueno', 'MUY BUENO', '#C4B5FD', 'border-lav-300/40 bg-lav-300/[0.06]', 'text-lav-300'),
  tier('bueno', 'BUENO', '#7C3AED', 'border-space-400/40 bg-space-500/[0.10]', 'text-space-400'),
  tier('mid', 'MID', '#A8A9B8', 'border-white/[0.10] bg-white/[0.03]', 'text-pearl-400'),
  tier('malo', 'MALO', '#45465A', 'border-white/[0.05] bg-black/40', 'text-pearl-400/60'),
  tier('tier-extra-1', 'NUEVO TIER', '#5EEAD4', 'border-turq-300/30 bg-turq-300/[0.05]', 'text-turq-300'),
  tier('tier-extra-2', 'NUEVO TIER', '#8B5CF6', 'border-space-500/40 bg-space-500/[0.08]', 'text-lav-300'),
  tier('tier-extra-3', 'NUEVO TIER', '#DDD6FE', 'border-lav-200/30 bg-lav-200/[0.05]', 'text-lav-200'),
];

export const MAX_TIERS = 8;
export const DEFAULT_TIERS: readonly TierDefinition[] = TIER_PALETTE.slice(0, 5);

/** Asignación itemId de competición -> tier (ausente = bandeja inicial). */
export type TierAssignments = Readonly<Partial<Record<string, TierId>>>;

/**
 * Item competible ya adaptado a una categoría. Torneo y tierlist consumen
 * esta forma común; la traducción Anime→Item vive en la estrategia (infra).
 */
export interface CompetitionItem {
  /** Único por categoría: "anime-21355" | "opening-21355" | "ending-21355". */
  id: string;
  categoryId: CategoryId;
  /** Nombre principal a mostrar (título del anime o del opening/ending si existe). */
  title: string;
  /** Contexto corto: temporada, o "Opening · <anime>". */
  subtitle: string;
  imageUrl: string | null;
  animeId: number;
}

/**
 * Strategy por categoría (patrón Strategy): cada categoría sabe convertir
 * un RealAnime en su CompetitionItem. Añadir una categoría = nueva estrategia,
 * sin tocar torneo ni tierlist (OCP).
 */
export interface ICategoryStrategy {
  readonly id: CategoryId;
  readonly label: string;
  readonly blurb: string;
  toItem(anime: RealAnime): CompetitionItem;
}

/** Registro de estrategias inyectado desde el composition root (DIP). */
export interface ICategoryRegistry {
  list(): readonly ICategoryStrategy[];
  get(id: CategoryId): ICategoryStrategy;
}
