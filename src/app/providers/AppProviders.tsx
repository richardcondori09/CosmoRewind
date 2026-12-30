import { useEffect, type ReactNode } from 'react';
import { AudioProvider } from '@/state/audio/AudioContext';
import { ScrollEngineContext } from '@/hooks/useScrollEngine';
import { scrollEngine } from '@/infrastructure/scroll/LenisScrollEngine';
import type { IScrollEngine } from '@/domain/scroll/scroll';

/**
 * Composition root de providers: inicializa el scroll suave (Lenis)
 * y expone el estado global de audio. Todo inyectable / sustituible.
 */
export function AppProviders({
  children,
  engine = scrollEngine,
}: {
  children: ReactNode;
  engine?: IScrollEngine;
}) {
  useEffect(() => {
    engine.init();
    return () => engine.destroy();
  }, [engine]);

  return (
    <ScrollEngineContext.Provider value={engine}>
      <AudioProvider>{children}</AudioProvider>
    </ScrollEngineContext.Provider>
  );
}
