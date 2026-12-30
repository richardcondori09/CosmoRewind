import { useEffect, useRef } from 'react';
import { ChevronDown, Play, Rewind } from 'lucide-react';
import { gsap } from '@/lib/gsap';
import { prefersReducedMotion } from '@/lib/cn';
import { site } from '@/config/site';
import { useAudio } from '@/state/audio/AudioContext';
import { useScrollEngine } from '@/hooks/useScrollEngine';
import { Button } from '@/components/ui/Button';
import banner from '@/img/banner2.webp';

/**
 * Hero a pantalla completa. "Empezar Rewind" es el gesto que desbloquea
 * el audio del navegador (audioUnlocked=true) y lleva a los clips.
 */
export function HeroSection() {
  const { audioUnlocked, rewindPlaying, rewindFinished, startRewindSequence } = useAudio();
  const scroll = useScrollEngine();
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!rootRef.current || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '[data-hero]',
        { opacity: 0, y: 34 },
        { opacity: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.12, delay: 0.15 },
      );
      gsap.fromTo(
        '[data-hero-bg]',
        { scale: 1.08 },
        { scale: 1, duration: 2.2, ease: 'power2.out' },
      );
    }, rootRef);
    return () => ctx.revert();
  }, []);

  const handleStart = async () => {
    // Gesto del usuario: desbloquea el audio y arranca la cinta 1→7.
    // Si ya está sonando, solo lleva al clip en curso.
    if (!rewindPlaying) await startRewindSequence();
    scroll.scrollTo('#clips');
  };

  return (
    <section ref={rootRef} className="relative flex flex-col overflow-hidden">
      {/* Banner principal arriba: la imagen destaca tal cual, sin velo que la tape */}
      <div className="relative h-[54svh] max-h-[620px] min-h-[340px] w-full overflow-hidden">
        <div data-hero-bg className="absolute inset-0">
          <img
            src={banner}
            alt={`Banner de ${site.streamer}`}
            className="h-full w-full object-cover object-center"
          />
        </div>
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-night-950" />

        {/* HUD tipo cinta VHS (sutil, solo sobre el banner) */}
        <div className="pointer-events-none absolute inset-x-0 top-20 z-10 flex items-center justify-between px-5 font-mono text-[11px] tracking-[0.25em] text-pearl-100/80 sm:px-10">
          <span className="flex items-center gap-2">
            <span className="rec-blink inline-block h-2 w-2 rounded-full bg-red-500" aria-hidden />
            REC
          </span>
          <span className="hidden sm:block">SP ▸ 0:00:00</span>
          <span>CH-01</span>
        </div>
      </div>

      {/* Descripción debajo del banner */}
      <div className="relative z-10 mx-auto w-full max-w-4xl px-5 py-12 text-center sm:px-8 sm:py-14">
        <p data-hero className="font-mono text-[11px] tracking-[0.4em] text-turq-300 uppercase">
          {site.streamer} presenta
        </p>
        <h1
          data-hero
          className="text-glow-lav mt-5 font-display text-[clamp(2.4rem,11.5vw,4.5rem)] font-bold tracking-tight break-words text-pearl-100 sm:text-7xl lg:text-8xl"
        >
          COSMO<span className="text-space-400">REWIND</span>
        </h1>
        <p data-hero className="mt-3 font-display text-xl font-medium tracking-wide text-lav-200 sm:text-2xl">
          El Anime Rewind de {site.streamer}
        </p>
        <p data-hero className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-pearl-400 sm:text-lg">
          {site.description}
        </p>

        <div data-hero className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <Button size="lg" onClick={() => void handleStart()} className="w-full sm:w-auto">
            {rewindPlaying || audioUnlocked ? <Play className="h-5 w-5" /> : <Rewind className="h-5 w-5" />}
            {rewindPlaying ? 'Rewind en marcha' : rewindFinished ? 'Volver a ver el Rewind' : 'Empezar Rewind'}
          </Button>
          <Button
            size="lg"
            variant="ghost"
            className="w-full sm:w-auto"
            onClick={() => scroll.scrollTo('#clips')}
          >
            Ver los clips
          </Button>
        </div>

        <p data-hero className="mt-6 font-mono text-[11px] tracking-[0.2em] text-pearl-400/80 uppercase">
          {rewindPlaying
            ? 'Sonando ▸ la cinta avanza sola hasta el clip 7'
            : rewindFinished
              ? 'Rewind completado ▸ sonido cortado'
              : audioUnlocked
                ? 'Audio desbloqueado ▸ pulsa para verlo de nuevo'
                : 'Con sonido · Pulsa para desbloquear el audio'}
        </p>
      </div>

      <div className="flex justify-center pb-8">
        <button
          data-hero
          onClick={() => scroll.scrollTo('#clips')}
          aria-label="Bajar a los clips"
          className="text-pearl-400 transition-colors hover:text-turq-300"
        >
          <ChevronDown className="h-6 w-6 animate-bounce" aria-hidden />
        </button>
      </div>
    </section>
  );
}
