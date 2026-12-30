import { createContext, useContext } from 'react';
import type { IScrollEngine } from '@/domain/scroll/scroll';

export const ScrollEngineContext = createContext<IScrollEngine | null>(null);

/** Acceso al motor de scroll inyectado (evita importar Lenis en la UI). */
export function useScrollEngine(): IScrollEngine {
  const engine = useContext(ScrollEngineContext);
  if (!engine) throw new Error('useScrollEngine debe usarse dentro de <AppProviders>.');
  return engine;
}
