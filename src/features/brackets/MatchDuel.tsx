import { useEffect, useRef } from 'react';
import { gsap } from '@/lib/gsap';
import { prefersReducedMotion } from '@/lib/cn';
import type { CompetitionItem } from '@/domain/animes/competition';

interface Props {
  matchKey: string;
  contenders: readonly [CompetitionItem, CompetitionItem];
  onPick: (itemId: string) => void;
}

/** Duelo 1 vs 1: dos tarjetas grandes; un clic hace avanzar al ganador. */
export function MatchDuel({ matchKey, contenders, onPick }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!rootRef.current || prefersReducedMotion()) return;
    const tween = gsap.fromTo(
      rootRef.current.querySelectorAll('[data-duel-card]'),
      { opacity: 0, scale: 0.96 },
      { opacity: 1, scale: 1, duration: 0.45, ease: 'power3.out', stagger: 0.08 },
    );
    return () => {
      tween.kill();
    };
  }, [matchKey]);

  return (
    <div ref={rootRef} className="relative grid gap-5 sm:grid-cols-2 sm:gap-8">
      {contenders.map((item, i) => (
        <button
          key={item.id}
          type="button"
          data-duel-card
          onClick={() => onPick(item.id)}
          aria-label={`Elegir a ${item.title} como ganador del duelo`}
          className="group relative cursor-pointer overflow-hidden rounded-3xl border border-white/[0.08] bg-matte-900 text-left transition-all duration-300 hover:-translate-y-1 hover:border-turq-400/60 hover:shadow-[0_20px_60px_-16px_rgba(46,196,182,0.45)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-turq-400/80"
        >
          <span className="sr-only">Contendiente {i + 1} de 2</span>
          <span className="relative block aspect-[16/11] overflow-hidden bg-night-800 sm:aspect-[4/5]">
            {item.imageUrl ? (
              <img
                src={item.imageUrl}
                alt=""
                loading="lazy"
                className="h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
              />
            ) : (
              <span className="flex h-full w-full items-center justify-center font-display text-5xl font-bold text-white/10">
                {item.title.charAt(0)}
              </span>
            )}
            <span className="absolute inset-0 bg-gradient-to-t from-matte-900 via-transparent to-transparent" />
          </span>
          <span className="block px-6 pt-5 pb-6">
            {item.subtitle && (
              <span className="block font-mono text-[11px] tracking-[0.25em] text-turq-300 uppercase">
                {item.subtitle}
              </span>
            )}
            <span className="block font-display text-2xl leading-tight font-bold break-words text-pearl-100">
              {item.title}
            </span>
            <span className="mt-3 block font-mono text-[10px] tracking-[0.25em] text-pearl-400 uppercase transition-colors group-hover:text-turq-300">
              Clic para elegir ▸
            </span>
          </span>
        </button>
      ))}

      <span
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-1/2 z-10 hidden h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-turq-400/50 bg-night-950 font-display text-sm font-bold text-turq-300 shadow-[0_0_24px_rgba(46,196,182,0.45)] sm:flex"
      >
        VS
      </span>
    </div>
  );
}
