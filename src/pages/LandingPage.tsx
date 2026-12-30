import type { IMilestoneRepository } from '@/domain/rewind/milestone';
import { useScrollReveal } from '@/hooks/useScrollReveal';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { FloatingAudioButton } from '@/components/layout/FloatingAudioButton';
import { RewindOverlay } from '@/components/vhs/RewindOverlay';
import { HeroSection } from '@/features/hero/HeroSection';
import { Marquee } from '@/features/marquee/Marquee';
import { RewindTimeline } from '@/features/rewind/RewindTimeline';
import { BracketTournament } from '@/features/brackets/BracketTournament';
import { TierList } from '@/features/tierlist/TierList';
import { CtaSection } from '@/features/cta/CtaSection';

/**
 * Composición de la landing (patrón Composition): la página solo ordena
 * secciones; cada feature es independiente y recibe lo que necesita por props.
 */
export function LandingPage({
  milestoneRepository,
}: {
  milestoneRepository: IMilestoneRepository;
}) {
  const rootRef = useScrollReveal<HTMLDivElement>();

  return (
    <div ref={rootRef} className="relative min-h-screen bg-night-950">
      <SiteHeader />
      <main>
        <HeroSection />
        <Marquee />
        <RewindTimeline repository={milestoneRepository} />
        <BracketTournament />
        <TierList />
        <CtaSection />
      </main>
      <SiteFooter />
      <FloatingAudioButton />
      <RewindOverlay />
    </div>
  );
}
