import { useCallback, useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { gsap } from '@/lib/gsap';
import { prefersReducedMotion } from '@/lib/cn';
import { shortAnimeTitle } from '@/domain/animes/anime';
import { REAL_ANIMES } from '@/data/animes';
import type { IMilestoneRepository } from '@/domain/rewind/milestone';
import { useCenterFocus } from '@/hooks/useCenterFocus';
import { useAudio } from '@/state/audio/AudioContext';
import { useScrollEngine } from '@/hooks/useScrollEngine';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { MilestoneCard } from './MilestoneCard';

/**
 * Recorrido vertical de COSMOKING.
 * - IntersectionObserver (useCenterFocus): marca el único clip en foco.
 * - GSAP ScrollTrigger: progreso del riel (scrub) + entrada de cada card.
 * Depende del puerto IMilestoneRepository, nunca del origen de los datos.
 */
export function RewindTimeline({ repository }: { repository: IMilestoneRepository }) {
  const milestones = repository.getAll();
  const { focusedId: ioFocusedId, register } = useCenterFocus<HTMLElement>(
    milestones.map((m) => m.id),
  );
  const { rewindPlaying, finishRewind } = useAudio();
  const scroll = useScrollEngine();
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLElement>(null);
  const railRef = useRef<HTMLDivElement>(null);

  const scrollToMilestone = useCallback(
    (index: number): void => {
      const target = milestones[index];
      if (target) scroll.scrollTo(`#milestone-${target.id}`);
    },
    [milestones, scroll],
  );

  // Al arrancar la cinta: cursor al primer clip y scroll suave hasta él.
  useEffect(() => {
    if (!rewindPlaying) return;
    setActiveIndex(0);
    const timer = window.setTimeout(() => scrollToMilestone(0), 250);
    return () => window.clearTimeout(timer);
    // Solo al pasar a "sonando" (no en cada cambio de índice, eso lo hace onClipEnded).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rewindPlaying]);

  // Fin de clip durante el Rewind → siguiente (con scroll) o cierre al acabar el último.
  const handleClipEnded = useCallback(
    (index: number): void => {
      if (index < milestones.length - 1) {
        setActiveIndex(index + 1);
        scrollToMilestone(index + 1);
      } else {
        scroll.scrollTo('#rewind-finale');
        finishRewind();
      }
    },
    [milestones.length, finishRewind, scrollToMilestone, scroll],
  );

  const focusedId = rewindPlaying ? milestones[activeIndex]?.id : ioFocusedId;

  useEffect(() => {
    if (!rootRef.current || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      // Progreso del riel ligado al avance por la sección.
      if (railRef.current) {
        gsap.fromTo(
          railRef.current,
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: 'none',
            transformOrigin: 'top',
            scrollTrigger: { trigger: '[data-milestone-list]', start: 'top 70%', end: 'bottom 55%', scrub: 0.4 },
          },
        );
      }
      // Entrada de cada hito al aparecer.
      gsap.utils.toArray<HTMLElement>('[data-milestone-card]').forEach((card) => {
        gsap.fromTo(
          card,
          { opacity: 0, y: 36 },
          {
            opacity: 1,
            y: 0,
            duration: 0.85,
            ease: 'power3.out',
            clearProps: 'opacity,transform', // devuelve el control visual a las clases (foco/desenfocado)
            scrollTrigger: { trigger: card, start: 'top 88%', once: true },
          },
        );
      });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  return (
    <section id="clips" ref={rootRef} className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading
          eyebrow="El recorrido · Volumen 01"
          title="Siete paradas, un año de canal"
          lead="Pulsa «Empezar Rewind» y los 7 clips suenan en orden, uno tras otro, avanzando solos hasta el último: al terminar, la cinta se corta. Sin Rewind, cada clip suena al llegar al centro y se detiene al salir."
        />

        <div data-milestone-list className="relative mx-auto mt-16 max-w-6xl">
          {/* Riel base + progreso (centrado en los nodos: left 17px + 18px de radio) */}
          <div aria-hidden className="absolute top-0 bottom-0 left-[17px] w-px bg-white/[0.08]" />
          <div
            ref={railRef}
            aria-hidden
            className="absolute top-0 bottom-0 left-[17px] w-px origin-top bg-gradient-to-b from-space-500 via-turq-400 to-lav-300 shadow-[0_0_10px_rgba(46,196,182,0.55)]"
          />

          <ol className="flex flex-col gap-16 sm:gap-20">
            {milestones.map((milestone, index) => (
              <li key={milestone.id} className="relative list-none pl-14 sm:pl-20">
                <MilestoneCard
                  milestone={milestone}
                  isFocused={focusedId === milestone.id}
                  focusRef={register(milestone.id)}
                  isRewindActive={rewindPlaying && index === activeIndex}
                  onClipEnded={rewindPlaying && index === activeIndex ? () => handleClipEnded(index) : undefined}
                />
              </li>
            ))}

            <li id="rewind-finale" className="relative list-none pl-14 sm:pl-20">
              <span
                aria-hidden
                className="absolute top-8 left-0 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-turq-400 bg-turq-400/20 text-turq-300 shadow-[0_0_16px_rgba(46,196,182,0.5)]"
              >
                <Sparkles className="h-4 w-4" aria-hidden />
              </span>

              <div className="overflow-hidden rounded-3xl border border-turq-400/20 bg-matte-900/90 p-6 shadow-[0_12px_32px_-16px_rgba(46,196,182,0.14)] sm:p-8">
                <p className="font-mono text-[11px] tracking-[0.3em] text-turq-300 uppercase">
                  Fin del rewind · 18 animes en directo
                </p>
                <h3 className="text-glow-turq mt-2 font-display text-2xl font-bold text-pearl-100 sm:text-3xl">
                  Gracias por ser parte de esta comunidad
                </h3>
                <p className="mt-2 max-w-2xl text-sm text-pearl-300">
                  Cada reacción, cada debate en el chat y cada episodio compartido hicieron inolvidable este año.
                </p>

                <div className="mt-6 grid grid-cols-6 gap-2 sm:grid-cols-9 sm:gap-2.5">
                  {REAL_ANIMES.slice(0, 18).map((anime) => {
                    const title = shortAnimeTitle(anime);
                    return (
                      <div
                        key={anime.id}
                        title={title}
                        className="group relative aspect-[3/4] overflow-hidden rounded-lg border border-white/10 bg-night-800"
                      >
                        {anime.coverImage ? (
                          <img
                            src={anime.coverImage}
                            alt={title}
                            loading="lazy"
                            className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <span className="flex h-full w-full items-center justify-center font-display text-sm font-bold text-white/25">
                            {title.charAt(0)}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </li>
          </ol>
        </div>
      </div>
    </section>
  );
}
