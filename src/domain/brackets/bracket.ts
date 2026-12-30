import type { CompetitionItem } from '@/domain/animes/competition';
import { shuffled } from '@/lib/shuffle';

/**
 * Motor de torneo por eliminación directa — lógica PURA (sin React).
 * Soporta cualquier n ≥ 2: si n no es potencia de 2, los mejores clasificados
 * reciben bye y solo se juega una ronda preliminar con el resto
 * (ej. 18 ítems → bracket de 32: 14 byes + 2 duelos preliminares → octavos).
 */
export type BracketSlot =
  | { kind: 'item'; item: CompetitionItem }
  | { kind: 'winnerOf'; matchId: string };

export interface Match {
  id: string;
  round: number;
  slots: readonly [BracketSlot, BracketSlot];
  winnerId: string | null;
}

export interface Bracket {
  rounds: readonly (readonly Match[])[];
  /** Tamaño del cuadro (siguiente potencia de 2 ≥ n). */
  size: number;
  /** Ítems que entran directos en la segunda ronda. */
  byes: number;
}

export function nextPowerOfTwo(n: number): number {
  let size = 1;
  while (size < n) size *= 2;
  return size;
}

const matchId = (round: number, index: number): string => `r${round}m${index}`;

function winnerSlots(previousRound: readonly Match[], round: number): Match[] {
  const matches: Match[] = [];
  for (let i = 0; i < previousRound.length; i += 2) {
    matches.push({
      id: matchId(round, i / 2),
      round,
      slots: [
        { kind: 'winnerOf', matchId: previousRound[i].id },
        { kind: 'winnerOf', matchId: previousRound[i + 1].id },
      ],
      winnerId: null,
    });
  }
  return matches;
}

/** Construye el cuadro barajado. `rng` inyectable para tests/reproducibilidad. */
export function createBracket(
  items: readonly CompetitionItem[],
  rng: () => number = Math.random,
): Bracket {
  if (items.length < 2) throw new Error('Un bracket necesita al menos 2 ítems.');

  const pool = shuffled(items, rng);
  const size = nextPowerOfTwo(items.length);
  const byes = size - items.length;
  const rounds: Match[][] = [];

  let firstRoundSlots: BracketSlot[];

  if (byes === 0) {
    firstRoundSlots = pool.map((item): BracketSlot => ({ kind: 'item', item }));
  } else {
    // Preliminar: (n − byes) ítems juegan; el resto espera como bye en 2ª ronda.
    const prelimCount = items.length - byes;
    const prelimMatches: Match[] = [];
    for (let i = 0; i < prelimCount; i += 2) {
      prelimMatches.push({
        id: matchId(0, i / 2),
        round: 0,
        slots: [
          { kind: 'item', item: pool[i] },
          { kind: 'item', item: pool[i + 1] },
        ],
        winnerId: null,
      });
    }
    rounds.push(prelimMatches);

    // 2ª ronda: ganadores preliminares intercalados con los byes.
    const byeItems = pool.slice(prelimCount);
    firstRoundSlots = [];
    prelimMatches.forEach((match, i) => {
      firstRoundSlots.push({ kind: 'winnerOf', matchId: match.id });
      const bye = byeItems[i];
      if (bye) firstRoundSlots.push({ kind: 'item', item: bye });
    });
    firstRoundSlots.push(...byeItems.slice(prelimMatches.length).map((item): BracketSlot => ({ kind: 'item', item })));
  }

  const firstRound: Match[] = [];
  for (let i = 0; i < firstRoundSlots.length; i += 2) {
    firstRound.push({
      id: matchId(rounds.length, i / 2),
      round: rounds.length,
      slots: [firstRoundSlots[i], firstRoundSlots[i + 1]],
      winnerId: null,
    });
  }
  rounds.push(firstRound);

  while (rounds[rounds.length - 1].length > 1) {
    rounds.push(winnerSlots(rounds[rounds.length - 1], rounds.length));
  }

  return { rounds, size, byes };
}

/** Resuelve un slot al ítem concreto (null si su partido origen aún no terminó). */
export function resolveSlot(slot: BracketSlot, bracket: Bracket): CompetitionItem | null {
  if (slot.kind === 'item') return slot.item;
  const origin = bracket.rounds.flat().find((m) => m.id === slot.matchId);
  if (!origin?.winnerId) return null;
  return resolveSlotInMatch(origin, bracket, origin.winnerId);
}

function resolveSlotInMatch(
  match: Match,
  bracket: Bracket,
  itemId: string,
): CompetitionItem | null {
  for (const slot of match.slots) {
    const item = slot.kind === 'item' ? slot.item : resolveSlot(slot, bracket);
    if (item?.id === itemId) return item;
  }
  return null;
}

export interface CurrentMatch {
  match: Match;
  roundIndex: number;
  matchIndex: number;
  contenders: readonly [CompetitionItem, CompetitionItem];
}

/** Primer duelo listo para jugar (ambos contendientes resueltos, sin ganador). */
export function getCurrentMatch(bracket: Bracket): CurrentMatch | null {
  for (const [roundIndex, round] of bracket.rounds.entries()) {
    for (const [matchIndex, match] of round.entries()) {
      if (match.winnerId) continue;
      const a = resolveSlot(match.slots[0], bracket);
      const b = resolveSlot(match.slots[1], bracket);
      if (a && b) return { match, roundIndex, matchIndex, contenders: [a, b] };
    }
  }
  return null;
}

/** Inmutable: devuelve un bracket nuevo con el ganador registrado. */
export function pickWinner(bracket: Bracket, matchIdToWin: string, itemId: string): Bracket {
  return {
    ...bracket,
    rounds: bracket.rounds.map((round) =>
      round.map((match) =>
        match.id === matchIdToWin ? { ...match, winnerId: itemId } : match,
      ),
    ),
  };
}

export function getChampion(bracket: Bracket): CompetitionItem | null {
  const final = bracket.rounds[bracket.rounds.length - 1]?.[0];
  if (!final?.winnerId) return null;
  return resolveSlotInMatch(final, bracket, final.winnerId);
}

/** "Preliminar" | "Octavos de final" | "Cuartos de final" | "Semifinal" | "Final". */
export function roundLabel(bracket: Bracket, roundIndex: number): string {
  const matches = bracket.rounds[roundIndex].length;
  if (bracket.byes > 0 && roundIndex === 0) return 'Ronda preliminar';
  if (matches === 1) return 'Final';
  if (matches === 2) return 'Semifinal';
  if (matches === 4) return 'Cuartos de final';
  if (matches === 8) return 'Octavos de final';
  return `Ronda de ${matches * 2}`;
}

export function bracketProgress(bracket: Bracket): { played: number; total: number } {
  const all = bracket.rounds.flat();
  return { played: all.filter((m) => m.winnerId).length, total: all.length };
}

/**
 * Bracket "mundial" de tamaño exacto (sin byes): usa la mayor potencia de 2
 * ≤ n y deja fuera al azar los que descuadran (ej. 35 → cuadro de 32, 3 fuera;
 * 18 → cuadro de 16, 2 fuera). Devuelve el bracket y los excluidos.
 */
export function createExactBracket(
  items: readonly CompetitionItem[],
  rng: () => number = Math.random,
): { bracket: Bracket; excluded: CompetitionItem[] } {
  if (items.length < 2) throw new Error('Un bracket necesita al menos 2 ítems.');

  let target = 1;
  while (target * 2 <= items.length) target *= 2;

  const pool = shuffled(items, rng);
  const entrants = pool.slice(0, target);
  const excluded = pool.slice(target);

  const rounds: Match[][] = [];
  const firstRound: Match[] = [];
  for (let i = 0; i < entrants.length; i += 2) {
    firstRound.push({
      id: matchId(0, i / 2),
      round: 0,
      slots: [
        { kind: 'item', item: entrants[i] },
        { kind: 'item', item: entrants[i + 1] },
      ],
      winnerId: null,
    });
  }
  rounds.push(firstRound);
  while (rounds[rounds.length - 1].length > 1) {
    rounds.push(winnerSlots(rounds[rounds.length - 1], rounds.length));
  }

  return { bracket: { rounds, size: target, byes: 0 }, excluded };
}

/** Etiqueta por tamaño de ronda para el bracket mundial (sin preliminar). */
export function exactRoundLabel(matchesInRound: number): string {
  if (matchesInRound === 1) return 'Final';
  if (matchesInRound === 2) return 'Semifinal';
  if (matchesInRound === 4) return 'Cuartos de final';
  if (matchesInRound === 8) return 'Octavos de final';
  if (matchesInRound === 16) return '16avos de final';
  return `Ronda de ${matchesInRound * 2}`;
}

/** Slot libre de relleno para completar el cuadro fijo de 32. */
export function placeholderItem(categoryId: CompetitionItem['categoryId'], i: number): CompetitionItem {
  return {
    id: `tbd-${i}`,
    categoryId,
    title: 'Slot libre',
    subtitle: 'TBD',
    imageUrl: null,
    animeId: -1,
  };
}

/**
 * Bracket mundial FIJO de `size` (32 por defecto): si hay más entradas, las
 * sobrantes quedan fuera al azar; si hay menos, se rellena con slots TBD
 * cuyos duelos se auto-resuelven a favor del rival real (o del primer TBD).
 * Rondas: 16avos (16 duelos) → octavos → cuartos → semis → final.
 */
export function createFixedBracket(
  items: readonly CompetitionItem[],
  size = 32,
  rng: () => number = Math.random,
): { bracket: Bracket; excluded: CompetitionItem[] } {
  if (items.length < 2) throw new Error('Un bracket necesita al menos 2 ítems.');

  const pool = shuffled(items, rng);
  const entrants = pool.slice(0, size);
  const excluded = pool.slice(size);
  const categoryId = entrants[0]?.categoryId ?? 'opening';
  while (entrants.length < size) entrants.push(placeholderItem(categoryId, entrants.length));

  const rounds: Match[][] = [];
  const firstRound: Match[] = [];
  for (let i = 0; i < entrants.length; i += 2) {
    firstRound.push({
      id: matchId(0, i / 2),
      round: 0,
      slots: [
        { kind: 'item', item: entrants[i] },
        { kind: 'item', item: entrants[i + 1] },
      ],
      winnerId: null,
    });
  }
  rounds.push(firstRound);
  while (rounds[rounds.length - 1].length > 1) {
    rounds.push(winnerSlots(rounds[rounds.length - 1], rounds.length));
  }

  const bracket: Bracket = { rounds, size, byes: 0 };

  // Auto-avance de slots libres, ronda a ronda (los winnerOf ya resueltos propagan).
  for (const round of bracket.rounds) {
    for (const match of round) {
      if (match.winnerId) continue;
      const a = resolveSlot(match.slots[0], bracket);
      const b = resolveSlot(match.slots[1], bracket);
      if (!a || !b) continue;
      const aTbd = a.animeId === -1;
      const bTbd = b.animeId === -1;
      if (aTbd && bTbd) match.winnerId = a.id;
      else if (aTbd) match.winnerId = b.id;
      else if (bTbd) match.winnerId = a.id;
    }
  }

  return { bracket, excluded };
}
