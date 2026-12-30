import { useEffect, useState } from 'react';
import { AppProviders } from '@/app/providers/AppProviders';
import { LinkTestView } from '@/features/linktest/LinkTestView';
import { PoolProvider } from '@/state/pool/PoolContext';
import { CompetitionProvider } from '@/state/competition/CompetitionContext';
import { LandingPage } from '@/pages/LandingPage';
import { GeneratedMilestoneRepository } from '@/infrastructure/rewind/GeneratedMilestoneRepository';
import { StaticCategoryRegistry } from '@/infrastructure/animes/categoryStrategies';
import { REAL_ANIMES } from '@/data/animes';
import { ANISONG_ENTRIES } from '@/data/anisongs';
import { presetToPoolItem } from '@/domain/animes/pool';

/**
 * Composition root: aquí se cablean los adaptadores concretos
 * (Lenis+GSAP, WebAudio, milestones generados, catálogo AniList estático
 * y estrategias por categoría) con el resto de la app.
 */
export default function App() {
  const [hash, setHash] = useState(window.location.hash);

  useEffect(() => {
    const onHashChange = (): void => setHash(window.location.hash);
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Vista de test de enlaces (#test-links), fuera del flujo principal.
  const isLinkTest = hash.startsWith('#test-links');

  return (
    <AppProviders>
      <PoolProvider
        presets={{
          // Torneo: 16 exactos (sin The Fragrant Flower ni Rent-a-Girlfriend).
          tournament: REAL_ANIMES.filter(
            (a) => a.id !== 181444 && a.id !== 113813,
          ).map(presetToPoolItem),
          tierlist: REAL_ANIMES.map(presetToPoolItem),
        }}
      >
        <CompetitionProvider
          categoryRegistry={new StaticCategoryRegistry()}
          anisongEntries={ANISONG_ENTRIES}
          animeTitles={Object.fromEntries(
            REAL_ANIMES.map((a) => [a.id, a.titleEnglish ?? a.titleRomaji]),
          )}
        >
          {isLinkTest ? (
            <LinkTestView />
          ) : (
            <LandingPage milestoneRepository={new GeneratedMilestoneRepository()} />
          )}
        </CompetitionProvider>
      </PoolProvider>
    </AppProviders>
  );
}
