import Lenis from 'lenis';
import { gsap, ScrollTrigger } from '@/lib/gsap';
import type { IScrollEngine } from '@/domain/scroll/scroll';

/**
 * Adaptador Lenis ↔ GSAP: Lenis aporta el scroll suave, GSAP su ticker
 * (un solo rAF) y ScrollTrigger se actualiza en cada avance de Lenis.
 */
export class LenisScrollEngine implements IScrollEngine {
  private lenis: Lenis | null = null;
  private tick: ((time: number) => void) | null = null;

  init(): void {
    if (this.lenis) return;
    this.lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 1 });

    this.lenis.on('scroll', ScrollTrigger.update);
    this.tick = (time) => this.lenis?.raf(time * 1000);
    gsap.ticker.add(this.tick);
    gsap.ticker.lagSmoothing(0);
  }

  destroy(): void {
    if (this.tick) gsap.ticker.remove(this.tick);
    this.tick = null;
    this.lenis?.destroy();
    this.lenis = null;
  }

  scrollTo(target: string | HTMLElement | number): void {
    if (this.lenis) {
      // Offset = header fijo (64px) + aire: sin esto el destino queda tapado
      // unos píxeles bajo la cabecera en CADA desplazamiento (hero, clips, avance del Rewind).
      const offset = typeof target === 'number' ? 0 : -76;
      this.lenis.scrollTo(target, { duration: 1.4, offset });
    } else if (typeof target === 'number') {
      window.scrollTo({ top: target, behavior: 'smooth' });
    } else if (typeof target === 'string') {
      document.querySelector(target)?.scrollIntoView({ behavior: 'smooth' });
    } else {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  }
}

/** Instancia de aplicación: el composition root la inyecta donde haga falta. */
export const scrollEngine: IScrollEngine = new LenisScrollEngine();
