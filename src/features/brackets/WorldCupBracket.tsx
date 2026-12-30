import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, MousePointerClick, Play, Trophy, X } from 'lucide-react';
import type { CompetitionItem } from '@/domain/animes/competition';
import {
  exactRoundLabel,
  getChampion,
  getCurrentMatch,
  resolveSlot,
  type Bracket,
  type Match,
} from '@/domain/brackets/bracket';
import { youtubeVideoId, type AnisongEntry } from '@/data/anisongs';
import { cn } from '@/lib/cn';
import { useDragScroll } from '@/lib/useDragScroll';
import { Button } from '@/components/ui/Button';

interface Props {
  kind: 'opening' | 'ending';
  bracket: Bracket;
  excluded: readonly CompetitionItem[];
  entryByItemId: ReadonlyMap<string, AnisongEntry>;
  /** Portadas del preset por AniList id (para la tarjeta del ganador). */
  coverByAnimeId?: Readonly<Record<number, string>>;
  onPick: (matchId: string, itemId: string) => void;
  onReshuffle: () => void;
}

const youtubeThumb = (entry: AnisongEntry | undefined): string | null => {
  const id = youtubeVideoId(entry?.youtubeUrl ?? null);
  return id ? `https://img.youtube.com/vi/${id}/mqdefault.jpg` : null;
};

interface ConnectorPath {
  d: string;
  won: boolean;
}

/**
 * Bracket mundial FIJO de 32 (16avos → octavos → cuartos → semis → final)
 * SIEMPRE abierto y con conectores SVG entre enfrentamientos (medidos del
 * DOM real). Pasar el mouse resalta el duelo listo y clic abre la ventana
 * flotante con ambas miniaturas: la miniatura abre el vídeo y el check
 * hace avanzar AL INSTANTE (sin pre-confirmación).
 */
export function WorldCupBracket({ kind, bracket, excluded, entryByItemId, coverByAnimeId, onPick, onReshuffle }: Props) {
  const [hoveredMatchId, setHoveredMatchId] = useState<string | null>(null);
  const [duelMatchId, setDuelMatchId] = useState<string | null>(null);
  const [playingItemId, setPlayingItemId] = useState<string | null>(null);
  const dragScroll = useDragScroll<HTMLDivElement>();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [paths, setPaths] = useState<ConnectorPath[]>([]);
  const [wrapSize, setWrapSize] = useState({ w: 0, h: 0 });
  const pathsKeyRef = useRef('');

  const champion = getChampion(bracket);
  const currentMatch = getCurrentMatch(bracket)?.match ?? null;

  // Al coronarse un ganador, la vista salta sola a su tarjeta con el reproductor.
  const championRef = useRef<HTMLDivElement>(null);
  const hadChampionRef = useRef(false);
  useEffect(() => {
    if (champion && !hadChampionRef.current) {
      const timer = window.setTimeout(() => {
        championRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 350);
      hadChampionRef.current = true;
      return () => window.clearTimeout(timer);
    }
    if (!champion) hadChampionRef.current = false;
  }, [champion]);

  const columns = useMemo(
    () =>
      bracket.rounds
        .map((round) => ({ label: exactRoundLabel(round.length), matches: round }))
        .filter((col) => col.matches.length > 0),
    [bracket],
  );

  // ── Conectores: líneas ortogonales chip → siguiente ronda, medidas del DOM.
  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;

    const compute = (): void => {
      const wr = wrap.getBoundingClientRect();
      const pos = new Map<string, { x: number; y: number; w: number; h: number }>();
      wrap.querySelectorAll<HTMLElement>('[data-match-id]').forEach((el) => {
        const r = el.getBoundingClientRect();
        pos.set(el.dataset.matchId as string, {
          x: r.left - wr.left + wrap.scrollLeft,
          y: r.top - wr.top + wrap.scrollTop,
          w: r.width,
          h: r.height,
        });
      });

      const next: ConnectorPath[] = [];
      bracket.rounds.forEach((round, roundIndex) => {
        if (roundIndex === bracket.rounds.length - 1) return;
        const nextRound = bracket.rounds[roundIndex + 1];
        round.forEach((match, matchIndex) => {
          const s = pos.get(match.id);
          const target = nextRound[Math.floor(matchIndex / 2)];
          const t = target ? pos.get(target.id) : undefined;
          if (!s || !t) return;
          const x1 = s.x + s.w;
          const y1 = s.y + s.h / 2;
          const x2 = t.x;
          const y2 = t.y + t.h / 2;
          const midX = x1 + (x2 - x1) / 2;
          next.push({ d: `M ${x1} ${y1} H ${midX} V ${y2} H ${x2}`, won: Boolean(match.winnerId) });
        });
      });

      const key = next.map((p) => p.d + String(p.won)).join('|');
      if (key !== pathsKeyRef.current) {
        pathsKeyRef.current = key;
        setPaths(next);
        setWrapSize({ w: wrap.scrollWidth, h: wrap.scrollHeight });
      }
    };

    compute();
    const observer = new ResizeObserver(compute);
    observer.observe(wrap);
    window.addEventListener('resize', compute);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', compute);
    };
  }, [bracket]);

  const duelMatch: Match | null = useMemo(() => {
    const match = bracket.rounds.flat().find((m) => m.id === duelMatchId) ?? null;
    if (!match || match.winnerId) return null;
    const a = resolveSlot(match.slots[0], bracket);
    const b = resolveSlot(match.slots[1], bracket);
    return a && b ? match : null;
  }, [bracket, duelMatchId]);

  const duelContenders = useMemo(() => {
    if (!duelMatch) return null;
    const a = resolveSlot(duelMatch.slots[0], bracket);
    const b = resolveSlot(duelMatch.slots[1], bracket);
    return a && b ? ([a, b] as const) : null;
  }, [duelMatch, bracket]);

  // Escape: cierra primero el vídeo flotante y después la ventana de duelo.
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape') return;
      if (playingItemId) setPlayingItemId(null);
      else if (duelMatchId) setDuelMatchId(null);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [playingItemId, duelMatchId]);

  const openMatch = (match: Match): void => {
    const a = resolveSlot(match.slots[0], bracket);
    const b = resolveSlot(match.slots[1], bracket);
    if (!a || !b || match.winnerId) return;
    setDuelMatchId(match.id);
  };

  const pick = (itemId: string): void => {
    if (!duelMatch) return;
    onPick(duelMatch.id, itemId); // sin pre-confirmación: el check avanza ya
    setDuelMatchId(null);
    setHoveredMatchId(null);
  };

  const kindLabel = kind === 'opening' ? 'Opening' : 'Ending';
  const playingItem = playingItemId
    ? (duelContenders?.find((c) => c.id === playingItemId) ?? null)
    : null;
  const playingEntry = playingItemId ? entryByItemId.get(playingItemId) : undefined;
  const playingVideoId = youtubeVideoId(playingEntry?.youtubeUrl ?? null);
  const championVideoId = champion
    ? youtubeVideoId(entryByItemId.get(champion.id)?.youtubeUrl ?? null)
    : null;

  return (
    <div>
      {champion && (
        <div
          ref={championRef}
          className="mx-auto mb-10 max-w-xl scroll-mt-24 rounded-3xl border border-turq-400/40 bg-matte-900 px-6 py-7 text-center shadow-[0_0_36px_rgba(46,196,182,0.35)]"
        >
          <p className="flex items-center justify-center gap-2 font-mono text-[11px] tracking-[0.35em] text-turq-300 uppercase">
            <Trophy className="h-4 w-4" aria-hidden /> {kindLabel} ganador
          </p>
          {coverByAnimeId?.[champion.animeId] ? (
            <img
              src={coverByAnimeId[champion.animeId]}
              alt={`Portada de ${champion.title}`}
              className="mx-auto mt-5 h-48 w-36 rounded-2xl border border-white/10 object-cover object-top shadow-[0_16px_40px_-12px_rgba(46,196,182,0.45)]"
            />
          ) : (
            <div className="mx-auto mt-5 flex h-48 w-36 items-center justify-center rounded-2xl border border-white/10 bg-night-800 font-display text-6xl font-bold text-space-400">
              {champion.title.charAt(0)}
            </div>
          )}
          <p className="text-glow-turq mt-5 font-display text-4xl font-bold tracking-[0.18em] text-turq-300">
            ¡GANADOR!
          </p>
          <p className="mt-3 font-display text-3xl font-bold break-words text-pearl-100">{champion.title}</p>
          <p className="mt-1 font-mono text-xs tracking-[0.2em] text-lav-300 uppercase">{champion.subtitle}</p>
          {championVideoId && (
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${championVideoId}?rel=0`}
              title={`${champion.subtitle} · ${champion.title} — anisong ganador`}
              loading="lazy"
              allow="accelerometer; encrypted-media; picture-in-picture"
              allowFullScreen
              className="mt-5 aspect-video w-full rounded-2xl border border-white/10 bg-black"
            />
          )}
          <Button className="mt-6" onClick={onReshuffle}>
            Re-sortear cuadro
          </Button>
        </div>
      )}

      <p className="mb-4 flex items-center justify-center gap-2 text-center font-mono text-[11px] tracking-[0.22em] text-pearl-400 uppercase">
        <MousePointerClick className="h-4 w-4 shrink-0 text-turq-400" aria-hidden />
        Pasa el mouse o haz clic en un enfrentamiento para decidirlo
      </p>

      {/* Bracket completo, siempre abierto, con conectores */}
      <div className="overflow-x-auto pb-2">
        <div ref={wrapRef} className="relative w-full min-w-[880px] lg:min-w-0">
          <svg
            aria-hidden
            className="pointer-events-none absolute top-0 left-0 z-0"
            width={wrapSize.w || undefined}
            height={wrapSize.h || undefined}
            style={{ width: wrapSize.w || '100%', height: wrapSize.h || '100%' }}
          >
            {paths.map((path, i) => (
              <path
                key={i}
                d={path.d}
                fill="none"
                stroke={path.won ? '#2EC4B6' : 'rgba(242,240,233,0.18)'}
                strokeWidth={path.won ? 2 : 1.5}
                strokeOpacity={path.won ? 0.85 : 1}
              />
            ))}
          </svg>

          <div className="relative z-10 flex gap-3 lg:gap-4">
            {columns.map((column, colIndex) => (
              <div key={colIndex} className="flex min-w-[168px] flex-1 flex-col lg:min-w-0">
                <p className="mb-3 text-center font-mono text-[10px] tracking-[0.18em] text-lav-300 uppercase">
                  {column.label}
                </p>
                <div className="flex flex-1 flex-col justify-around gap-2.5">
                  {column.matches.map((match) => (
                    <MatchChip
                      key={match.id}
                      match={match}
                      bracket={bracket}
                      entryByItemId={entryByItemId}
                      highlighted={match.id === hoveredMatchId || match.id === duelMatchId}
                      isCurrent={match.id === currentMatch?.id}
                      onHover={(id) => setHoveredMatchId(id)}
                      onOpen={() => openMatch(match)}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {excluded.length > 0 && (
        <p className="mt-3 text-center font-mono text-[10px] tracking-[0.18em] text-pearl-400/80 uppercase">
          Fuera del cuadro por sorteo: {excluded.map((i) => `${i.subtitle} · ${i.title}`).join('  ·  ')}
        </p>
      )}

      {/* Ventana flotante del duelo (hover resalta, clic abre; check = avanza).
          Portal a <body>: los ancestros con transform de GSAP anclarían el
          `fixed` a su caja y la ventana aparecería desplazada hacia abajo. */}
      {duelMatch && duelContenders && createPortal(
        <div
          ref={dragScroll.ref}
          role="dialog"
          aria-modal="true"
          aria-label={`Duelo ${duelContenders[0].subtitle} contra ${duelContenders[1].subtitle}`}
          className="fixed inset-0 z-[70] overflow-y-auto bg-night-950/90 p-4 backdrop-blur-sm"
          onMouseDown={dragScroll.onMouseDown}
          onClick={() => {
            if (!dragScroll.didDrag()) setDuelMatchId(null);
          }}
        >
          <div
            className="mx-auto my-6 w-full max-w-4xl rounded-3xl border border-white/[0.09] bg-night-900 p-5 sm:my-12 sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <p className="pt-2 font-mono text-[11px] tracking-[0.3em] text-turq-300 uppercase">
                {exactRoundLabel(bracket.rounds[duelMatch.round].length)} · Toca la miniatura para escuchar
              </p>
              <button
                type="button"
                onClick={() => setDuelMatchId(null)}
                aria-label="Cerrar duelo"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 text-pearl-100 transition-colors hover:border-turq-400/60 hover:text-turq-300 focus-visible:ring-2 focus-visible:ring-turq-400/70 focus-visible:outline-none"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>

            <h3 className="mt-3 text-center font-display text-2xl font-bold break-words text-pearl-100 sm:text-3xl">
              {duelContenders[0].subtitle} — {duelContenders[0].title}
              <span className="mx-3 text-turq-400">vs</span>
              {duelContenders[1].subtitle} — {duelContenders[1].title}
            </h3>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              {duelContenders.map((item) => (
                <AnisongPlayer
                  key={item.id}
                  item={item}
                  entry={entryByItemId.get(item.id)}
                  onPick={() => pick(item.id)}
                  onPlay={() => setPlayingItemId(item.id)}
                />
              ))}
            </div>

            <p className="mt-5 text-center font-mono text-[10px] tracking-[0.22em] text-pearl-400/80 uppercase">
              El check hace avanzar al instante · Sin pre-confirmación
            </p>
          </div>
        </div>,
        document.body,
      )}

      {/* Ventana flotante de vídeo (también en portal: centrada en pantalla) */}
      {playingItem && playingVideoId && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Reproductor: ${playingItem.subtitle} de ${playingItem.title}`}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-night-950/90 p-4 backdrop-blur-sm"
          onClick={() => setPlayingItemId(null)}
        >
          <div className="w-full max-w-3xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="min-w-0 truncate font-display text-base font-bold text-pearl-100">
                {playingItem.subtitle} · {playingItem.title}
              </p>
              <button
                type="button"
                onClick={() => setPlayingItemId(null)}
                aria-label="Cerrar reproductor"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 text-pearl-100 transition-colors hover:border-turq-400/60 hover:text-turq-300 focus-visible:ring-2 focus-visible:ring-turq-400/70 focus-visible:outline-none"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${playingVideoId}?autoplay=1&rel=0`}
              title={`${playingItem.subtitle} · ${playingItem.title}`}
              allow="accelerometer; autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
              className="aspect-video w-full rounded-2xl border border-white/10 bg-black"
            />
            {playingEntry?.youtubeUrl && (
              <p className="mt-3 text-right">
                <a
                  href={playingEntry.youtubeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-[11px] tracking-[0.2em] text-lav-300 uppercase underline-offset-4 transition-colors hover:text-turq-300"
                >
                  ¿Bloqueado al embeber? Mirar en YouTube ↗
                </a>
              </p>
            )}
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}

function MatchChip({
  match,
  bracket,
  entryByItemId,
  highlighted,
  isCurrent,
  onHover,
  onOpen,
}: {
  match: Match;
  bracket: Bracket;
  entryByItemId: ReadonlyMap<string, AnisongEntry>;
  highlighted: boolean;
  isCurrent: boolean;
  onHover: (matchId: string | null) => void;
  onOpen: () => void;
}) {
  const resolved = match.slots.map((slot) => resolveSlot(slot, bracket));
  const ready = Boolean(resolved[0] && resolved[1] && !match.winnerId && resolved[0] && resolved[1] && resolved[0].animeId !== -1 && resolved[1].animeId !== -1);

  return (
    <button
      type="button"
      data-match-id={match.id}
      disabled={!ready}
      onClick={onOpen}
      onMouseEnter={() => {
        if (ready) onHover(match.id);
      }}
      onMouseLeave={() => onHover(null)}
      aria-label={
        resolved[0] && resolved[1]
          ? `Duelo ${resolved[0].subtitle} ${resolved[0].title} contra ${resolved[1].subtitle} ${resolved[1].title}${ready ? '. Clic para decidir' : ''}`
          : 'Enfrentamiento pendiente'
      }
      className={cn(
        'w-full overflow-hidden rounded-xl border text-left transition-all duration-200',
        'focus-visible:ring-2 focus-visible:ring-turq-400/80 focus-visible:outline-none',
        highlighted
          ? 'border-turq-400 shadow-[0_0_18px_rgba(46,196,182,0.45)]'
          : isCurrent
            ? 'border-turq-400/60 shadow-[0_0_10px_rgba(46,196,182,0.25)]'
            : 'border-white/[0.09]',
        ready
          ? 'cursor-pointer bg-matte-900 hover:border-turq-400/70'
          : 'cursor-default bg-matte-950/70',
      )}
    >
      {resolved.map((item, i) => {
        const won = item !== null && match.winnerId === item.id;
        const lost = item !== null && match.winnerId !== null && !won;
        const thumb = item ? youtubeThumb(entryByItemId.get(item.id)) : null;
        return (
          <span
            key={i}
            className={cn(
              'flex items-center gap-2 px-2 py-1.5',
              i === 0 && 'border-b border-white/[0.06]',
              won && 'bg-turq-400/[0.12]',
              lost && 'opacity-45',
            )}
          >
            {thumb ? (
              <img src={thumb} alt="" loading="lazy" className="h-8 w-12 shrink-0 rounded object-cover" />
            ) : (
              <span className="flex h-8 w-12 shrink-0 items-center justify-center rounded bg-night-800 font-mono text-[8px] tracking-widest text-pearl-400 uppercase">
                {item ? item.subtitle.split(' ')[0] : '—'}
              </span>
            )}
            <span className="min-w-0 flex-1">
              <span className={cn('block font-mono text-[9px] tracking-[0.18em] uppercase', won ? 'text-turq-300' : 'text-lav-300')}>
                {item ? item.subtitle : 'Por definir'}
              </span>
              <span className="block text-[12px] leading-tight font-semibold break-words text-pearl-100">
                {item ? item.title : '—'}
              </span>
            </span>
            {won && <Check className="h-4 w-4 shrink-0 text-turq-300" aria-hidden />}
          </span>
        );
      })}
    </button>
  );
}

function AnisongPlayer({
  item,
  entry,
  onPick,
  onPlay,
}: {
  item: CompetitionItem;
  entry: AnisongEntry | undefined;
  /** El check hace avanzar al instante (sin pre-confirmación). */
  onPick: () => void;
  onPlay: () => void;
}) {
  const videoId = youtubeVideoId(entry?.youtubeUrl ?? null);
  const thumb = youtubeThumb(entry);

  return (
    <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-matte-950/60 transition-colors hover:border-turq-400/40">
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <div className="min-w-0">
          <p className="font-mono text-[10px] tracking-[0.25em] text-turq-300 uppercase">{item.subtitle}</p>
          <p className="truncate font-display text-base font-bold text-pearl-100">{item.title}</p>
        </div>
        <button
          type="button"
          onClick={onPick}
          aria-label={`Hacer avanzar a ${item.subtitle} de ${item.title}`}
          className={cn(
            'flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-all duration-200',
            'border-lav-300/40 text-lav-300 hover:border-turq-400 hover:bg-turq-400 hover:text-night-950 hover:shadow-[0_0_18px_rgba(46,196,182,0.6)]',
            'focus-visible:ring-2 focus-visible:ring-turq-400/80 focus-visible:outline-none',
          )}
        >
          <Check className="h-5 w-5" aria-hidden />
        </button>
      </div>

      {videoId ? (
        <button
          type="button"
          onClick={onPlay}
          aria-label={`Reproducir ${item.subtitle} de ${item.title} en ventana flotante`}
          className="group relative block aspect-video w-full cursor-pointer overflow-hidden bg-black focus-visible:ring-2 focus-visible:ring-turq-400/80 focus-visible:outline-none"
        >
          {thumb && <img src={thumb} alt="" className="h-full w-full object-cover opacity-90 transition-opacity group-hover:opacity-100" />}
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-space-500/90 text-pearl-100 shadow-[0_0_24px_rgba(124,58,237,0.6)] transition-transform group-hover:scale-110">
              <Play className="ml-0.5 h-6 w-6" aria-hidden />
            </span>
          </span>
        </button>
      ) : (
        <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 bg-night-800 px-6 text-center">
          <p className="font-display text-sm font-semibold text-pearl-100">Sin miniatura todavía</p>
          <p className="max-w-xs text-xs leading-relaxed text-pearl-400">
            Pega el enlace de YouTube en <span className="font-mono text-turq-300">src/data/anisongs.json</span>{' '}
            (id: <span className="font-mono">{entry?.id ?? '—'}</span>) y aparecerá la miniatura.
          </p>
        </div>
      )}
    </div>
  );
}
