import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, TriangleAlert } from 'lucide-react';
import type { Milestone } from '@/domain/rewind/milestone';
import { cn } from '@/lib/cn';

interface Props {
  milestone: Milestone;
  /** true solo cuando este card ocupa el centro del viewport (o es el clip activo del Rewind). */
  isFocused: boolean;
  /** audioUnlocked && !muted global: si es true el clip suena; si no, va muteado. */
  canPlayWithAudio: boolean;
  /** La cinta está corriendo: sin loop, al acabar el clip se avanza al siguiente. */
  isRewindActive?: boolean;
  /** Se invoca al terminar este clip DURANTE el Rewind (nunca en modo libre). */
  onEnded?: () => void;
}

/**
 * Escenario de vídeo de un hito. SRP: solo el ciclo de vida del <video>.
 * - En foco: reproduce (con audio si canPlayWithAudio, muteado si no).
 * - Fuera de foco: pausa y limpia el estado (currentTime a 0, control manual reseteado).
 * - Si la URL falla/caduca (onError), fallback limpio con reintento.
 * preload="metadata" siempre: la cinta no descarga los 7 clips de golpe.
 */
export function VideoStage({ milestone, isFocused, canPlayWithAudio, isRewindActive = false, onEnded }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  /** Override del control manual; null = manda el foco (autoplay al entrar, pausa al salir). */
  const [override, setOverride] = useState<'play' | 'pause' | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [errored, setErrored] = useState(false);
  const [hasEnded, setHasEnded] = useState(false);
  const [retryNonce, setRetryNonce] = useState(0);

  // Al salir del foco se limpia el estado del control manual y el "terminado"
  // (clave: al cortarse el Rewind el último clip NO se repite en bucle).
  useEffect(() => {
    if (!isFocused) {
      setOverride(null);
      setHasEnded(false);
    }
  }, [isFocused]);

  const shouldPlay = !hasEnded && (override ? override === 'play' : isFocused);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || errored) return;

    video.muted = !canPlayWithAudio;

    if (shouldPlay) {
      // NotAllowedError/AbortError son esperables (cambio rápido de foco): se ignoran.
      video.play().catch(() => undefined);
    } else {
      video.pause();
      if (!isFocused) {
        try {
          video.currentTime = 0;
        } catch {
          /* metadatos aún no cargados: sin efecto */
        }
      }
    }
  }, [shouldPlay, isFocused, canPlayWithAudio, errored, retryNonce, hasEnded]);

  const handleRetry = (): void => {
    setErrored(false);
    setHasEnded(false);
    setOverride(null);
    setRetryNonce((n) => n + 1); // remonta el <video> con estado limpio
  };

  if (errored) {
    return (
      <div
        role="alert"
        className="flex aspect-video w-full flex-col items-center justify-center gap-3 bg-night-800 px-6 text-center"
      >
        <TriangleAlert className="h-8 w-8 text-turq-400" aria-hidden />
        <p className="font-display text-base font-semibold text-pearl-100">
          Clip no disponible
        </p>
        <p className="max-w-xs text-sm text-pearl-400">
          La URL de «{milestone.title}» falló o caducó. Puedes reintentar la carga.
        </p>
        <button
          type="button"
          onClick={handleRetry}
          className="mt-1 inline-flex items-center gap-2 rounded-full border border-turq-400/50 px-4 py-2 text-sm font-medium text-turq-300 transition-colors hover:bg-turq-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-turq-400/70"
        >
          <RotateCcw className="h-4 w-4" aria-hidden /> Reintentar
        </button>
      </div>
    );
  }

  const togglePlayback = (): void => {
    setHasEnded(false);
    setOverride(isPlaying ? 'pause' : 'play');
  };

  return (
    <div className="relative aspect-video w-full overflow-hidden bg-night-800">
      <video
        key={retryNonce}
        ref={videoRef}
        src={milestone.videoUrl}
        poster={milestone.posterUrl || undefined}
        preload="metadata"
        loop={!isRewindActive}
        playsInline
        aria-label={`Clip de ${milestone.title}`}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => {
          setHasEnded(true);
          if (isRewindActive) onEnded?.();
        }}
        onError={() => setErrored(true)}
        className="h-full w-full object-cover"
      />

      <span className="absolute top-3 left-3 rounded-md bg-black/55 px-2 py-1 font-mono text-[10px] tracking-[0.18em] text-turq-300 backdrop-blur-sm">
        {milestone.label}
      </span>
      <span
        className={cn(
          'absolute right-3 bottom-3 rounded-md bg-black/55 px-2 py-1 font-mono text-[10px] tracking-[0.18em] backdrop-blur-sm transition-colors',
          canPlayWithAudio ? 'text-turq-300' : 'text-pearl-100/70',
        )}
      >
        {canPlayWithAudio ? 'AUDIO ▸ ON' : 'MUTE'}
      </span>

      {/* Control mínimo accesible */}
      <button
        type="button"
        onClick={togglePlayback}
        aria-label={
          isPlaying ? `Pausar clip de ${milestone.title}` : `Reproducir clip de ${milestone.title}`
        }
        aria-pressed={isPlaying}
        className={cn(
          'absolute bottom-3 left-3 flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-md transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-turq-400/80',
          isFocused
            ? 'border-turq-400/60 bg-turq-400/20 text-turq-300 opacity-100'
            : 'border-white/15 bg-black/50 text-pearl-100 opacity-80 hover:opacity-100',
        )}
      >
        {isPlaying ? (
          <Pause className="h-4 w-4" aria-hidden />
        ) : (
          <Play className="ml-0.5 h-4 w-4" aria-hidden />
        )}
      </button>
    </div>
  );
}
