import { Clapperboard } from 'lucide-react';
import { site } from '@/config/site';
import { useScrollEngine } from '@/hooks/useScrollEngine';

const LINKS = [
  { label: 'Clips', target: '#clips' },
  { label: 'Torneo', target: '#torneo' },
  { label: 'Tierlist', target: '#tierlist' },
];

/** Cabecera fija: mínima, se vuelve sólida tras el hero. */
export function SiteHeader() {
  const scroll = useScrollEngine();
  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-white/[0.04] bg-night-950/60 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
        <button
          onClick={() => scroll.scrollTo(0)}
          className="flex items-center gap-2.5 font-display text-sm font-bold tracking-[0.18em] text-pearl-100"
          aria-label="Volver arriba"
        >
          <Clapperboard className="h-5 w-5 text-turq-400" aria-hidden />
          {site.streamer}
          <span className="font-mono text-[10px] font-normal tracking-[0.3em] text-lav-300">
            REWIND
          </span>
        </button>
        <nav className="hidden items-center gap-8 sm:flex" aria-label="Secciones">
          {LINKS.map((l) => (
            <button
              key={l.target}
              onClick={() => scroll.scrollTo(l.target)}
              className="text-sm text-pearl-400 transition-colors hover:text-turq-300"
            >
              {l.label}
            </button>
          ))}
        </nav>
      </div>
    </header>
  );
}
