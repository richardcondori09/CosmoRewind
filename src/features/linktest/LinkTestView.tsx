import { createPortal } from 'react-dom';
import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Play, Search, X } from 'lucide-react';
import { SHORT_ANIME_TITLES } from '@/domain/animes/anime';
import { ANISONG_ENTRIES, youtubeVideoId, type AnisongEntry } from '@/data/anisongs';
import { CategorySelector } from '@/components/anime/CategorySelector';

type Filter = 'all' | 'opening' | 'ending';

const displayAnime = (entry: AnisongEntry): string =>
  SHORT_ANIME_TITLES[entry.animeId] ?? entry.animeTitle;

/**
 * Vista de TEST (#test-links, fuera del flujo principal): lista TODOS los
 * openings y endings cargados con su miniatura para reproducirlos uno a uno
 * y detectar cuáles bloquea YouTube al embeber en tu región. Sin marcas:
 * los bloqueados se reemplazan directamente en anisongs.json.
 */
const GATE_KEY = 'cosmorewind:test-unlocked';

export function LinkTestView() {
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [playingId, setPlayingId] = useState<string | null>(null);
  // Puerta simple (guiño del canal, sin seguridad real): clave «rata».
  const [unlocked, setUnlocked] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(GATE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState(false);

  const entries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ANISONG_ENTRIES.filter((e) => {
      if (filter !== 'all' && e.kind !== filter) return false;
      if (!q) return true;
      const haystack = `${e.label} ${displayAnime(e)} ${e.animeTitle} ${e.songTitle ?? ''}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [filter, query]);

  const openings = ANISONG_ENTRIES.filter((e) => e.kind === 'opening').length;
  const endings = ANISONG_ENTRIES.filter((e) => e.kind === 'ending').length;
  const playing = ANISONG_ENTRIES.find((e) => e.id === playingId) ?? null;
  const playingVideoId = youtubeVideoId(playing?.youtubeUrl ?? null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') setPlayingId(null);
    };
    if (playingId) document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [playingId]);

  const renderGroup = (title: string, list: AnisongEntry[]) =>
    list.length > 0 && (
      <section key={title} className="mt-10">
        <h2 className="font-mono text-[11px] tracking-[0.3em] text-turq-300 uppercase">{title}</h2>
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {list.map((entry) => (
            <TestCard key={entry.id} entry={entry} onPlay={() => setPlayingId(entry.id)} />
          ))}
        </ul>
      </section>
    );

  if (!unlocked) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-night-950 px-5 py-14">
        <form
          className="w-full max-w-sm rounded-3xl border border-white/[0.09] bg-night-900 p-7 text-center"
          onSubmit={(e) => {
            e.preventDefault();
            if (password.trim().toLowerCase() === 'rata') {
              try {
                sessionStorage.setItem(GATE_KEY, '1');
              } catch {
                /* sin storage: queda desbloqueado en memoria */
              }
              setUnlocked(true);
              setPasswordError(false);
            } else {
              setPasswordError(true);
            }
          }}
        >
          <p className="font-mono text-[11px] tracking-[0.35em] text-turq-300 uppercase">
            Zona secreta del canal
          </p>
          <h1 className="mt-3 font-display text-2xl font-bold text-pearl-100">Test de enlaces</h1>
          <p className="mt-2 text-sm text-pearl-400">Escribe la contraseña del canal para entrar.</p>
          <label htmlFor="test-password" className="sr-only">
            Contraseña
          </label>
          <input
            id="test-password"
            type="password"
            autoFocus
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setPasswordError(false);
            }}
            placeholder="Contraseña…"
            className="mt-5 w-full rounded-full border border-white/[0.12] bg-matte-950 px-5 py-3 text-center text-base text-pearl-100 placeholder:text-pearl-400/60 focus:border-turq-400/60 focus:ring-2 focus:ring-turq-400/40 focus:outline-none"
          />
          {passwordError && (
            <p role="alert" className="mt-3 text-sm text-lav-300">
              Esa no es… inténtalo de nuevo
            </p>
          )}
          <button
            type="submit"
            className="mt-5 w-full cursor-pointer rounded-full bg-space-500 px-6 py-3 font-display text-sm font-semibold text-pearl-100 transition-colors hover:bg-space-400 focus-visible:ring-2 focus-visible:ring-turq-400/70 focus-visible:outline-none"
          >
            Entrar
          </button>
          <a
            href="#clips"
            className="mt-4 inline-block font-mono text-[10px] tracking-[0.25em] text-pearl-400/70 uppercase transition-colors hover:text-turq-300"
          >
            Volver a CosmoRewind
          </a>
        </form>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-night-950 py-10 sm:py-14">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <a
          href="#clips"
          className="inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.25em] text-lav-300 uppercase transition-colors hover:text-turq-300"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden /> Volver a CosmoRewind
        </a>

        <h1 className="mt-6 font-display text-4xl font-bold text-pearl-100">Test de enlaces</h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-pearl-400">
          Reproduce cada opening/ending y anota los que YouTube bloquee al embeber en tu
          región: se reemplazan directamente en{' '}
          <span className="font-mono text-turq-300">src/data/anisongs.json</span>.
        </p>
        <p className="mt-3 font-mono text-[11px] tracking-[0.2em] text-pearl-400 uppercase">
          {openings} openings · {endings} endings
        </p>

        <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <CategorySelector
            ariaLabel="Filtrar por tipo"
            options={[
              { id: 'all', label: 'Todos' },
              { id: 'opening', label: 'Openings' },
              { id: 'ending', label: 'Endings' },
            ]}
            value={filter}
            onChange={setFilter}
          />
          <div className="relative w-full sm:max-w-xs">
            <label htmlFor="linktest-search" className="sr-only">
              Buscar por anime o canción
            </label>
            <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-pearl-400" aria-hidden />
            <input
              id="linktest-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar anime o canción…"
              className="w-full rounded-full border border-white/[0.1] bg-matte-900 py-2.5 pr-5 pl-11 text-sm text-pearl-100 placeholder:text-pearl-400/60 focus:border-turq-400/60 focus:ring-2 focus:ring-turq-400/40 focus:outline-none"
            />
          </div>
        </div>

        {filter === 'all' ? (
          <>
            {renderGroup('Openings', entries.filter((e) => e.kind === 'opening'))}
            {renderGroup('Endings', entries.filter((e) => e.kind === 'ending'))}
          </>
        ) : entries.length > 0 ? (
          renderGroup(filter === 'opening' ? 'Openings' : 'Endings', entries)
        ) : (
          <p className="mt-10 rounded-2xl border border-dashed border-white/[0.12] bg-matte-950/60 px-6 py-10 text-center text-sm text-pearl-400">
            Nada por aquí con ese filtro.
          </p>
        )}
      </div>

      {/* Reproductor de prueba (portal, centrado en pantalla) */}
      {playing && playingVideoId &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Probando ${playing.label} de ${displayAnime(playing)}`}
            className="fixed inset-0 z-[80] flex items-center justify-center bg-night-950/90 p-4 backdrop-blur-sm"
            onClick={() => setPlayingId(null)}
          >
            <div className="w-full max-w-3xl" onClick={(e) => e.stopPropagation()}>
              <div className="mb-3 flex items-center justify-between gap-3">
                <p className="min-w-0 truncate font-display text-base font-bold text-pearl-100">
                  {playing.label} · {displayAnime(playing)}
                  {playing.songTitle ? ` — ${playing.songTitle}` : ''}
                </p>
                <button
                  type="button"
                  onClick={() => setPlayingId(null)}
                  aria-label="Cerrar reproductor de prueba"
                  className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/15 text-pearl-100 transition-colors hover:border-turq-400/60 hover:text-turq-300 focus-visible:ring-2 focus-visible:ring-turq-400/70 focus-visible:outline-none"
                >
                  <X className="h-5 w-5" aria-hidden />
                </button>
              </div>
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${playingVideoId}?autoplay=1&rel=0`}
                title={`${playing.label} · ${displayAnime(playing)}`}
                allow="accelerometer; autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
                className="aspect-video w-full rounded-2xl border border-white/10 bg-black"
              />
              {playing.youtubeUrl && (
                <p className="mt-3 text-right">
                  <a
                    href={playing.youtubeUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono text-[11px] tracking-[0.2em] text-lav-300 uppercase underline-offset-4 transition-colors hover:text-turq-300"
                  >
                    Abrir en YouTube ↗
                  </a>
                </p>
              )}
            </div>
          </div>,
          document.body,
        )}
    </main>
  );
}

function TestCard({
  entry,
  onPlay,
}: {
  entry: AnisongEntry;
  onPlay: () => void;
}) {
  const videoId = youtubeVideoId(entry.youtubeUrl);
  const thumb = videoId ? `https://img.youtube.com/vi/${videoId}/mqdefault.jpg` : null;

  return (
    <li className="overflow-hidden rounded-xl border border-white/[0.08] bg-matte-900">
      <button
        type="button"
        onClick={onPlay}
        disabled={!videoId}
        aria-label={`Probar ${entry.label} de ${displayAnime(entry)}`}
        className="group relative block aspect-video w-full cursor-pointer overflow-hidden bg-night-800 focus-visible:ring-2 focus-visible:ring-turq-400/80 focus-visible:outline-none disabled:cursor-default"
      >
        {thumb ? (
          <img src={thumb} alt="" loading="lazy" className="h-full w-full object-cover opacity-90 transition-opacity group-hover:opacity-100" />
        ) : (
          <span className="flex h-full w-full items-center justify-center font-mono text-[10px] tracking-[0.25em] text-pearl-400 uppercase">
            Sin enlace
          </span>
        )}
        {videoId && (
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-space-500/90 text-pearl-100 transition-transform group-hover:scale-110">
              <Play className="ml-0.5 h-5 w-5" aria-hidden />
            </span>
          </span>
        )}
      </button>

      <div className="px-3 py-3">
        <p className="font-mono text-[10px] tracking-[0.22em] text-turq-300 uppercase">{entry.label}</p>
        <p className="mt-1 text-sm leading-snug font-semibold break-words text-pearl-100">{displayAnime(entry)}</p>
        {entry.songTitle && (
          <p className="mt-0.5 text-[11px] leading-snug break-words text-pearl-400">{entry.songTitle}</p>
        )}
        <div className="mt-3">
          {entry.youtubeUrl && (
            <a
              href={entry.youtubeUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.1] px-3 py-1.5 font-mono text-[11px] tracking-wider text-lav-300 uppercase transition-colors hover:border-turq-400/50 hover:text-turq-300"
            >
              YouTube ↗
            </a>
          )}
        </div>
      </div>
    </li>
  );
}
