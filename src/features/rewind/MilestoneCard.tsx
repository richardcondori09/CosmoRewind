import { useEffect, useRef } from 'react';
import { gsap } from '@/lib/gsap';
import { prefersReducedMotion } from '@/lib/cn';
import type { Milestone } from '@/domain/rewind/milestone';
import { useAudio } from '@/state/audio/AudioContext';
import { cn } from '@/lib/cn';
import { VideoStage } from './VideoStage';
import { AudioFallbackNotice } from './AudioFallbackNotice';

interface Props {
  milestone: Milestone;
  isFocused: boolean;
  /** Callback ref del IntersectionObserver (useCenterFocus.register). */
  focusRef: (el: HTMLElement | null) => void;
  /** La cinta está corriendo y este es el clip en curso. */
  isRewindActive?: boolean;
  /** Al terminar ESTE clip durante el Rewind: avanzar al siguiente. */
  onClipEnded?: () => void;
}

/**
 * Tarjeta de un hito del recorrido. Compone VideoStage + AudioFallbackNotice
 * y traduce el estado global de audio a props concretas para el escenario.
 */
export function MilestoneCard({ milestone, isFocused, focusRef, isRewindActive = false, onClipEnded }: Props) {
  const { audioUnlocked, muted, startRewind } = useAudio();
  const canPlayWithAudio = audioUnlocked && !muted;
  const articleRef = useRef<HTMLElement>(null);

  // Animación suave al entrar como clip activo del Rewind (avance automático).
  useEffect(() => {
    if (!isRewindActive || !isFocused || !articleRef.current || prefersReducedMotion()) return;
    const tween = gsap.fromTo(
      articleRef.current,
      { opacity: 0.35, y: 26 },
      { opacity: 1, y: 0, duration: 0.65, ease: 'power2.out', clearProps: 'opacity,transform' },
    );
    return () => {
      tween.kill();
    };
  }, [isFocused, isRewindActive]);

  const setRefs = (el: HTMLElement | null): void => {
    articleRef.current = el;
    focusRef(el);
  };

  return (
    <article
      id={`milestone-${milestone.id}`}
      ref={setRefs}
      data-focus-id={milestone.id}
      data-milestone-card
      aria-current={isFocused ? 'true' : undefined}
      className={cn(
        'relative w-full transition-all duration-500',
        isFocused ? 'opacity-100' : 'opacity-70',
      )}
    >
      {/* Nodo sobre el riel (el <li> aporta el padding que lo separa de la tarjeta) */}
      <span
        aria-hidden
        className={cn(
          'absolute top-10 -left-14 z-10 flex h-9 w-9 items-center justify-center rounded-full border font-mono text-[11px] font-semibold transition-all duration-500 sm:-left-20',
          isFocused
            ? 'border-turq-400 bg-turq-400/20 text-turq-300 shadow-[0_0_16px_rgba(46,196,182,0.5)]'
            : 'border-white/15 bg-matte-900 text-pearl-400',
        )}
      >
        {String(milestone.index).padStart(2, '0')}
      </span>

      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_260px] lg:items-center lg:gap-8">
        <div
          className={cn(
            'overflow-hidden rounded-2xl border bg-matte-900 transition-all duration-500',
            isFocused
              ? 'border-turq-400/40 shadow-[0_24px_60px_-16px_rgba(46,196,182,0.30)]'
              : 'border-white/[0.06]',
          )}
        >
        <VideoStage
          milestone={milestone}
          isFocused={isFocused}
          canPlayWithAudio={canPlayWithAudio}
          isRewindActive={isRewindActive}
          onEnded={onClipEnded}
        />
        <div className="p-5 sm:p-6">
          <p className="font-mono text-[11px] tracking-[0.3em] text-turq-300 uppercase">
            {milestone.label}
          </p>
          <h3 className="mt-2 font-display text-2xl font-semibold text-pearl-100">
            {milestone.title}
          </h3>
          {isFocused && (
            <AudioFallbackNotice
              audioUnlocked={audioUnlocked}
              muted={muted}
              onEnableAudio={() => void startRewind()}
            />
          )}
        </div>
      </div>

      {milestone.comment && (
        <aside
          className={cn(
            'mt-4 transition-all duration-700 ease-out lg:mt-0',
            isFocused
              ? 'translate-x-0 opacity-100'
              : 'translate-x-2 opacity-40',
          )}
        >
          <p
            className={cn(
              'line-clamp-2 font-display text-base leading-snug font-medium tracking-tight italic transition-colors duration-500 sm:text-lg',
              isFocused
                ? 'bg-gradient-to-r from-pearl-100 via-turq-200 to-pearl-200 bg-clip-text text-transparent drop-shadow-[0_2px_12px_rgba(46,196,182,0.25)]'
                : 'text-pearl-400',
            )}
          >
            “{milestone.comment}”
          </p>
        </aside>
      )}
      </div>
    </article>
  );
}
