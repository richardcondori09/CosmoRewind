import { useMemo, useState } from 'react';
import { ArrowLeft, Dices, PencilLine, Swords, Trophy } from 'lucide-react';
import {
  bracketProgress,
  getChampion,
  getCurrentMatch,
  roundLabel,
} from '@/domain/brackets/bracket';
import { ANISONG_ENTRIES } from '@/data/anisongs';
import { REAL_ANIMES } from '@/data/animes';
import { useCompetition } from '@/state/competition/CompetitionContext';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Button } from '@/components/ui/Button';
import { CategorySelector } from '@/components/anime/CategorySelector';
import { MatchDuel } from './MatchDuel';
import { WorldCupBracket } from './WorldCupBracket';
import { ExportSummaryButton } from '@/features/export/ExportSummaryButton';
import { PoolManager } from '@/features/pool/PoolManager';

/**
 * Torneos del canal, según categoría:
 * - Anime: duelos 1 vs 1 sobre el POOL del visitante (click en la card).
 * - Opening/Ending: bracket mundial fijo de 32 sobre el preset base,
 *   con reproductores de YouTube y elección inmediata (WorldCupBracket).
 * El estado vive en CompetitionProvider; aquí solo se orquesta la vista.
 */
export function BracketTournament() {
  const [editingPool, setEditingPool] = useState(false);
  const competition = useCompetition();
  const { tournamentCategory, setTournamentCategory, strategies } = competition;
  const isAnisong = tournamentCategory !== 'anime';
  const kind = tournamentCategory === 'anime' ? null : tournamentCategory;

  const animeBracket = competition.getBracket('anime');
  const champion = animeBracket ? getChampion(animeBracket) : null;
  const current = animeBracket ? getCurrentMatch(animeBracket) : null;
  const { played, total } = animeBracket
    ? bracketProgress(animeBracket)
    : { played: 0, total: 0 };

  const anisongBracket = kind ? competition.getAnisongBracket(kind) : null;
  const anisongProgress = anisongBracket
    ? bracketProgress(anisongBracket)
    : { played: 0, total: 0 };

  const entryByItemId = useMemo(
    () => new Map(ANISONG_ENTRIES.map((entry) => [`anisong-${entry.id}`, entry])),
    [],
  );

  const reshuffle = (): void => {
    if (kind) competition.reshuffleAnisong(kind);
    else competition.reshuffleTournament('anime');
  };

  const activePlayed = isAnisong ? anisongProgress.played : played;
  const activeTotal = isAnisong ? anisongProgress.total : total;

  return (
    <section id="torneo" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading
          eyebrow="Torneo COSMOKING"
          title="Torneo"
          lead={
            isAnisong
              ? 'Eliminatorias de 32 hasta la final: pasa el mouse o haz clic en un enfrentamiento para decidirlo.'
              : 'Enfrentamientos 1 vs 1: haz clic en una card para hacer avanzar a sus contendientes.'
          }
        />

        <div className="mt-10 flex justify-center" data-reveal>
          <CategorySelector
            ariaLabel="Categoría del torneo"
            options={strategies}
            value={tournamentCategory}
            onChange={setTournamentCategory}
          />
        </div>

        {kind && (
          <div className="mt-4 flex flex-col items-center gap-2" data-reveal>
            <span className="font-mono text-[10px] tracking-[0.25em] text-pearl-400 uppercase">
              Tamaño del cuadro
            </span>
            <CategorySelector
              ariaLabel="Tamaño del cuadro del torneo"
              options={[
                { id: '32', label: '32 · 16avos' },
                { id: '16', label: '16 · Octavos' },
              ]}
              value={String(competition.anisongSize[kind])}
              onChange={(id) =>
                competition.setAnisongSize(kind, id === '16' ? 16 : 32)
              }
            />
          </div>
        )}

        <div className="mx-auto mt-12 max-w-6xl" data-reveal>
          {editingPool && !isAnisong ? (
            <div className="rounded-3xl border border-white/[0.09] bg-night-900/80 p-5 sm:p-8">
              <div className="mb-6 flex items-center justify-between gap-4 border-b border-white/[0.06] pb-4">
                <Button variant="ghost" onClick={() => setEditingPool(false)}>
                  <ArrowLeft className="h-4 w-4" aria-hidden /> Volver al torneo
                </Button>
              </div>
              <PoolManager poolKind="tournament" />
            </div>
          ) : (
            <>
              <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                <p className="font-mono text-[11px] tracking-[0.25em] text-pearl-400 uppercase">
                  {isAnisong
                    ? `${activePlayed}/${activeTotal} duelos jugados`
                    : champion
                      ? 'Torneo completado'
                      : current && animeBracket
                        ? `${roundLabel(animeBracket, current.roundIndex)} · Duelo ${current.matchIndex + 1} · ${played}/${total} jugados`
                        : ''}
                </p>
                <div className="flex flex-wrap gap-3">
                  {!isAnisong && (
                    <Button variant="ghost" onClick={() => setEditingPool(true)}>
                      <PencilLine className="h-4 w-4" aria-hidden /> Edición de pool
                    </Button>
                  )}
                  <Button variant="ghost" onClick={reshuffle}>
                    <Dices className="h-4 w-4" aria-hidden /> Re-sortear brackets
                  </Button>
                  <ExportSummaryButton variant={tournamentCategory} />
                </div>
              </div>

              <div
                className="mb-8 h-1.5 overflow-hidden rounded-full bg-white/[0.06]"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={activeTotal}
                aria-valuenow={activePlayed}
                aria-label="Progreso del torneo"
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-space-500 via-turq-400 to-lav-300 transition-all duration-500"
                  style={{ width: `${activeTotal ? (activePlayed / activeTotal) * 100 : 0}%` }}
                />
              </div>

          {kind ? (
            anisongBracket ? (
              <WorldCupBracket
                kind={kind}
                bracket={anisongBracket}
                excluded={competition.getAnisongExcluded(kind)}
                entryByItemId={entryByItemId}
                coverByAnimeId={Object.fromEntries(
                  REAL_ANIMES.filter((a) => a.coverImage).map((a) => [a.id, a.coverImage as string]),
                )}
                onPick={(matchId, itemId) => competition.pickAnisongWinner(kind, matchId, itemId)}
                onReshuffle={() => competition.reshuffleAnisong(kind)}
              />
            ) : (
              <p className="rounded-2xl border border-white/[0.08] bg-matte-900 px-6 py-8 text-center text-sm text-pearl-400">
                Aún no hay {kind === 'opening' ? 'openings' : 'endings'} suficientes en
                src/data/anisongs.json para montar el cuadro (mínimo 2).
              </p>
            )
          ) : !animeBracket ? (
            <p className="rounded-2xl border border-white/[0.08] bg-matte-900 px-6 py-8 text-center text-sm text-pearl-400">
              Tu pool tiene menos de 2 animes: ábrelo con «Edición de pool» y añade más para montar el torneo.
            </p>
          ) : champion ? (
            <div className="mx-auto max-w-md overflow-hidden rounded-3xl border border-turq-400/40 bg-matte-900 px-6 py-8 text-center shadow-[0_24px_70px_-18px_rgba(46,196,182,0.4)]">
              {champion.imageUrl && (
                <div className="mx-auto mb-6 w-44 overflow-hidden rounded-2xl border border-white/10 shadow-lg sm:w-52">
                  <img src={champion.imageUrl} alt="" className="aspect-[3/4] w-full object-cover" />
                </div>
              )}
              <div>
                <p className="flex items-center justify-center gap-2 font-mono text-[11px] tracking-[0.35em] text-turq-300 uppercase">
                  <Trophy className="h-4 w-4" aria-hidden /> Ganador del torneo
                </p>
                <h3 className="text-glow-turq mt-3 font-display text-3xl font-bold break-words text-pearl-100 sm:text-4xl">
                  {champion.title}
                </h3>
                <div className="mt-7 flex flex-wrap justify-center gap-3">
                  <Button onClick={reshuffle}>
                    <Swords className="h-4 w-4" aria-hidden /> Jugar otro torneo
                  </Button>
                  <ExportSummaryButton variant="anime" />
                </div>
              </div>
            </div>
          ) : current ? (
            <MatchDuel
              matchKey={current.match.id}
              contenders={current.contenders}
              onPick={(itemId) =>
                competition.pickTournamentWinner('anime', current.match.id, itemId)
              }
            />
          ) : null}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
