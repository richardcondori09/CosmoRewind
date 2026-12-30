import { site } from '@/config/site';

export function SiteFooter() {
  return (
    <footer className="border-t border-white/[0.05] bg-matte-950">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-3 px-5 py-10 text-center sm:px-8">
        <p className="font-display text-sm font-bold tracking-[0.2em] text-pearl-100">
          {site.streamer}
          <span className="ml-2 font-mono text-[10px] font-normal tracking-[0.3em] text-lav-300">
            {site.brand.toUpperCase()}
          </span>
        </p>
        <p className="max-w-md text-sm text-pearl-400">
          Hecho con cariño para la comunidad. Los clips pertenecen a sus respectivos autores.
        </p>
        <p className="font-mono text-[11px] tracking-[0.25em] text-pearl-400/60">
          © {new Date().getFullYear()} {site.streamer}
        </p>
        <a
          href="#test-links"
          className="font-mono text-[10px] tracking-[0.25em] text-pearl-400/50 uppercase underline-offset-4 transition-colors hover:text-turq-300 hover:underline"
        >
          Test de enlaces OP/ED
        </a>
      </div>
    </footer>
  );
}
