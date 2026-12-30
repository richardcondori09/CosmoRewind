import { useEffect, useRef } from 'react';
import { gsap } from '@/lib/gsap';
import { useAudio } from '@/state/audio/AudioContext';
import { prefersReducedMotion } from '@/lib/cn';

/**
 * Transición VHS/CRT al pulsar "Empezar Rewind": barrido con scanlines
 * MUY ligeras que dura <1s. Es el ÚNICO sitio donde aparecen las scanlines
 * (la UI normal queda limpia). Se dispara al pasar audioUnlocked a true.
 */
export function RewindOverlay() {
  const { audioUnlocked } = useAudio();
  const ref = useRef<HTMLDivElement>(null);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (!audioUnlocked || !ref.current || prefersReducedMotion()) return;

    const tween = gsap.timeline()
      .fromTo(
        ref.current,
        { opacity: 0, yPercent: -100 },
        { opacity: 1, yPercent: 0, duration: 0.28, ease: 'power2.in' },
      )
      .to(ref.current, { opacity: 0, yPercent: 100, duration: 0.45, ease: 'power2.out', delay: 0.08 });

    return () => {
      tween.kill();
    };
  }, [audioUnlocked]);

  return (
    <div
      ref={ref}
      aria-hidden
      className="vhs-scanlines vhs-flicker pointer-events-none fixed inset-0 z-[60] opacity-0"
    />
  );
}
