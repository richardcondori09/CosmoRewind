import { forwardRef, useLayoutEffect, useRef, useState } from 'react';
import { site } from '@/config/site';
import { shortAnimeTitle } from '@/domain/animes/anime';
import { REAL_ANIMES } from '@/data/animes';
import type { CompetitionItem } from '@/domain/animes/competition';
import type { TierId } from '@/domain/animes/competition';

/**
 * Tarjeta capturable del resumen. SOLO estilos inline con colores hex/rgba:
 * html-to-image serializa el DOM a SVG y los colores oklch/clases utilitarias
 * de Tailwind v4 (y los filtros/backdrop-blur) pueden rasterizar a negro.
 * Nada de sombras pesadas ni filtros: fondo plano índigo noche + acentos sólidos.
 */
const COVER_BY_TITLE = new Map(
  REAL_ANIMES.filter((a) => a.coverImage).map((a) => [shortAnimeTitle(a), a.coverImage as string]),
);

const INK = '#F2F0E9';
const MUTED = '#A8A9B8';
const TURQ = '#2EC4B6';
const LAV = '#C4B5FD';
const PURPLE = '#7C3AED';
const PANEL = '#12122A';
const LINE = 'rgba(242,240,233,0.14)';

export interface SummaryBracketRound {
  label: string;
  matches: { a: string; b: string; winner: string | null }[];
}

export interface TierGroup {
  tierId: TierId;
  label: string;
  /** Color sólido de la fila (hex del tier vivo, también tiers personalizados). */
  hex: string;
  names: readonly string[];
}

interface Props {
  winner: CompetitionItem | null;
  winnerCategoryLabel: string;
  tierCategoryLabel: string;
  tierGroups: readonly TierGroup[];
  poolNames: readonly string[];
  /** Si la portada falla al rasterizar (CORS), se reintenta sin imágenes. */
  hideImages: boolean;
  /** Resumen individual por sección: solo ganador o solo tierlist. */
  showWinner?: boolean;
  showTiers?: boolean;
  /** Portada ya convertida a dataURL (embebida fiable en el PNG). */
  coverSrc?: string | null;
  /** Bracket completo (solo resúmenes de opening/ending). */
  bracketRounds?: readonly SummaryBracketRound[];
}

export const ShareSummaryCard = forwardRef<HTMLDivElement, Props>(function ShareSummaryCard(
  { winner, winnerCategoryLabel, tierCategoryLabel, tierGroups, poolNames, hideImages, showWinner = true, showTiers = true, coverSrc = null, bracketRounds },
  ref,
) {
  const [imgBroken, setImgBroken] = useState(false);

  // Conectores del bracket en el PNG: SVG medido del DOM (viaja en la
  // captura igual que el resto de la tarjeta, como en la web).
  const bracketWrapRef = useRef<HTMLDivElement>(null);
  const [connectors, setConnectors] = useState<{ d: string; won: boolean }[]>([]);
  const [wrapSize, setWrapSize] = useState({ w: 0, h: 0 });
  const connectorsKeyRef = useRef('');

  useLayoutEffect(() => {
    const wrap = bracketWrapRef.current;
    if (!wrap || !bracketRounds?.length) return;

    const compute = (): void => {
      const wr = wrap.getBoundingClientRect();
      const pos = new Map<string, { x: number; y: number; w: number; h: number }>();
      wrap.querySelectorAll<HTMLElement>('[data-summary-match]').forEach((el) => {
        const r = el.getBoundingClientRect();
        pos.set(el.dataset.summaryMatch as string, {
          x: r.left - wr.left,
          y: r.top - wr.top,
          w: r.width,
          h: r.height,
        });
      });
      const next: { d: string; won: boolean }[] = [];
      bracketRounds.forEach((round, roundIndex) => {
        if (roundIndex === bracketRounds.length - 1) return;
        round.matches.forEach((match, matchIndex) => {
          const s = pos.get(`${roundIndex}-${matchIndex}`);
          const t = pos.get(`${roundIndex + 1}-${Math.floor(matchIndex / 2)}`);
          if (!s || !t) return;
          const x1 = s.x + s.w;
          const y1 = s.y + s.h / 2;
          const x2 = t.x;
          const y2 = t.y + t.h / 2;
          const midX = x1 + (x2 - x1) / 2;
          next.push({ d: `M ${x1} ${y1} H ${midX} V ${y2} H ${x2}`, won: Boolean(match.winner) });
        });
      });
      const key = next.map((p) => p.d + String(p.won)).join('|');
      if (key !== connectorsKeyRef.current) {
        connectorsKeyRef.current = key;
        setConnectors(next);
        setWrapSize({ w: wrap.scrollWidth, h: wrap.scrollHeight });
      }
    };

    compute();
    const observer = new ResizeObserver(compute);
    observer.observe(wrap);
    return () => observer.disconnect();
  }, [bracketRounds]);
  // La portada puede venir como dataURL (coverSrc) aunque el item no tenga
  // imageUrl propia (caso anisongs): sin esto el resumen salía con la inicial.
  const showCover = Boolean(coverSrc ?? winner?.imageUrl) && !hideImages && !imgBroken;
  const today = new Date().toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });

  return (
    <div
      ref={ref}
      style={{
        width: '100%',
        maxWidth: 760,
        margin: '0 auto',
        backgroundColor: '#0B0B1E',
        color: INK,
        borderRadius: 24,
        padding: '34px 34px 28px',
        fontFamily: 'Inter, system-ui, sans-serif',
        boxSizing: 'border-box',
      }}
    >
      {/* Marca */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <div style={{ fontFamily: '"Space Grotesk", system-ui, sans-serif', fontSize: 30, fontWeight: 700, letterSpacing: 2, lineHeight: 1 }}>
            {site.streamer}
          </div>
          <div style={{ marginTop: 6, fontSize: 11, letterSpacing: 4, color: TURQ, textTransform: 'uppercase' }}>
            {site.brand} · Resumen
          </div>
        </div>
        <div
          style={{
            fontSize: 11,
            letterSpacing: 2,
            color: LAV,
            border: `1px solid ${LINE}`,
            borderRadius: 999,
            padding: '7px 14px',
            textTransform: 'uppercase',
            whiteSpace: 'nowrap',
          }}
        >
          {showWinner ? winnerCategoryLabel : tierCategoryLabel}
        </div>
      </div>

      <div style={{ height: 1, backgroundColor: LINE, margin: '24px 0' }} />

      {showWinner && (<>
      {/* Ganador del torneo de esta sección */}
      <div style={{ fontSize: 11, letterSpacing: 4, color: MUTED, textTransform: 'uppercase' }}>
        Ganador — {winnerCategoryLabel}
      </div>
      {winner ? (
        <div style={{ display: 'flex', gap: 22, marginTop: 16, alignItems: 'center', flexWrap: 'wrap' }}>
          {showCover ? (
            <img
              src={coverSrc ?? winner.imageUrl ?? undefined}
              alt=""
              onError={() => setImgBroken(true)}
              style={{ width: 118, height: 148, objectFit: 'cover', objectPosition: 'top', borderRadius: 16, border: `1px solid ${LINE}`, backgroundColor: PANEL }}
            />
          ) : (
            <div
              style={{
                width: 118, height: 148, borderRadius: 16, backgroundColor: PANEL, border: `1px solid ${LINE}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontFamily: '"Space Grotesk", system-ui, sans-serif', fontSize: 52, fontWeight: 700, color: PURPLE,
              }}
            >
              {winner.title.charAt(0)}
            </div>
          )}
          <div style={{ flex: '1 1 260px', minWidth: 0 }}>
            <span
              style={{
                display: 'inline-block', backgroundColor: TURQ, color: '#0B0B1E',
                fontSize: 12, fontWeight: 800, letterSpacing: 3, borderRadius: 999,
                padding: '6px 16px', marginBottom: 12,
              }}
            >
              ★ GANADOR
            </span>
            <div style={{ fontFamily: '"Space Grotesk", system-ui, sans-serif', fontSize: 34, fontWeight: 700, lineHeight: 1.1 }}>{winner.title}</div>
            <div style={{ marginTop: 8, fontSize: 13, color: TURQ, letterSpacing: 2, textTransform: 'uppercase' }}>{winner.subtitle}</div>
            <div style={{ marginTop: 12, fontSize: 13, color: MUTED }}>Ganador del torneo · {site.streamer}</div>
          </div>
        </div>
      ) : (
        <p style={{ marginTop: 14, fontSize: 15, color: MUTED }}>
          Aún no hay ganador en esta categoría: termina el torneo y vuelve a generar el resumen.
        </p>
      )}

      {bracketRounds && bracketRounds.length > 0 && (
        <div style={{ marginTop: 26 }}>
          <div style={{ fontSize: 11, letterSpacing: 4, color: MUTED, textTransform: 'uppercase' }}>
            Bracket completo
          </div>
          <div ref={bracketWrapRef} style={{ position: 'relative', marginTop: 12 }}>
            <svg
              style={{
                position: 'absolute', top: 0, left: 0, zIndex: 0,
                width: wrapSize.w || '100%', height: wrapSize.h || '100%',
                pointerEvents: 'none',
              }}
              width={wrapSize.w || undefined}
              height={wrapSize.h || undefined}
            >
              {connectors.map((path, i) => (
                <path
                  key={i}
                  d={path.d}
                  fill="none"
                  stroke={path.won ? TURQ : 'rgba(242,240,233,0.35)'}
                  strokeWidth={path.won ? 2 : 1.5}
                  strokeOpacity={path.won ? 0.9 : 1}
                />
              ))}
            </svg>
            <div style={{ display: 'flex', gap: 14, position: 'relative', zIndex: 1 }}>
            {bracketRounds.map((round, roundIndex) => (
              <div key={roundIndex} style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                <div style={{ fontSize: 9, letterSpacing: 1.5, color: LAV, textTransform: 'uppercase', textAlign: 'center', marginBottom: 8 }}>
                  {round.label}
                </div>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-around', gap: 6 }}>
                  {round.matches.map((match, matchIndex) => (
                    <div
                      key={matchIndex}
                      data-summary-match={`${roundIndex}-${matchIndex}`}
                      style={{
                        borderRadius: 8, overflow: 'hidden',
                        border: match.winner && roundIndex === bracketRounds.length - 1 ? `2px solid ${TURQ}` : `1px solid ${LINE}`,
                        backgroundColor: PANEL,
                      }}
                    >
                      {[match.a, match.b].map((label, slotIndex) => {
                        const isWinner = match.winner !== null && label === match.winner;
                        const isLastRound = roundIndex === bracketRounds.length - 1;
                        return (
                          <div
                            key={slotIndex}
                            style={{
                              padding: '5px 7px', fontSize: 10, lineHeight: 1.45,
                              ...(slotIndex === 0 ? { borderBottom: `1px solid ${LINE}` } : {}),
                              ...(isWinner
                                ? { backgroundColor: TURQ, color: '#0B0B1E', fontWeight: 800, ...(isLastRound ? { fontSize: 12 } : {}) }
                                : { color: match.winner ? MUTED : '#F2F0E9' }),
                            }}
                          >
                            {isWinner && isLastRound ? `★ ${label}` : label}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            ))}
            </div>
          </div>
        </div>
      )}
      </>)}

      {showWinner && showTiers && <div style={{ height: 1, backgroundColor: LINE, margin: '26px 0 22px' }} />}

      {showTiers && (<>
      {/* Acomodo de la tierlist */}
      <div style={{ fontSize: 11, letterSpacing: 4, color: MUTED, textTransform: 'uppercase' }}>
        Tierlist — {tierCategoryLabel}
      </div>
      <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
        {tierGroups.map((group) => (
          <div
            key={group.tierId}
            style={{
              display: 'flex', alignItems: 'stretch', borderRadius: 12, overflow: 'hidden',
              border: `1px solid ${LINE}`, backgroundColor: PANEL,
            }}
          >
            <div
              style={{
                width: 112, flexShrink: 0, backgroundColor: group.hex, color: '#0B0B1E',
                display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center',
                fontFamily: '"Space Grotesk", system-ui, sans-serif', fontWeight: 700, fontSize: 13,
                letterSpacing: 1, padding: '10px 6px', textTransform: 'uppercase',
              }}
            >
              {group.label}
            </div>
            <div style={{ flex: 1, padding: '10px 14px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, fontSize: 13, lineHeight: 1.4, color: group.names.length ? INK : MUTED }}>
              {group.names.length ? (
                group.names.map((name) => {
                  const cover = !hideImages ? COVER_BY_TITLE.get(name) : undefined;
                  return (
                    <span
                      key={name}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 7,
                        padding: cover ? '3px 9px 3px 3px' : '4px 9px',
                        borderRadius: 8,
                        backgroundColor: 'rgba(255,255,255,0.04)',
                        border: `1px solid ${LINE}`,
                        color: INK,
                        fontSize: 12,
                        fontWeight: 500,
                      }}
                    >
                      {cover && (
                        <img
                          src={cover}
                          alt=""
                          style={{
                            width: 32,
                            height: 44,
                            objectFit: 'cover',
                            borderRadius: 5,
                            flexShrink: 0,
                          }}
                        />
                      )}
                      <span>{name}</span>
                    </span>
                  );
                })
              ) : (
                '—'
              )}
            </div>
          </div>
        ))}
      </div>
      {poolNames.length > 0 && (
        <p style={{ marginTop: 12, fontSize: 12, color: MUTED, lineHeight: 1.6 }}>
          <span style={{ letterSpacing: 2, textTransform: 'uppercase', fontSize: 10.5 }}>Sin clasificar: </span>
          {poolNames.join('  ·  ')}
        </p>
      )}
      </>)}

      <div style={{ marginTop: 26, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, fontSize: 10.5, letterSpacing: 2.5, color: MUTED, textTransform: 'uppercase' }}>
        <span>{site.streamer} · {site.brand}</span>
        <span>{today}</span>
      </div>
    </div>
  );
});
