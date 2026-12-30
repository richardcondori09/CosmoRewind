import { VolumeX } from 'lucide-react';

interface Props {
  audioUnlocked: boolean;
  muted: boolean;
  /** Gesto que desbloquea el audio (startRewind del store global). */
  onEnableAudio: () => void;
}

/**
 * Aviso accionable cuando un clip en foco no puede sonar:
 * aún no desbloqueado (invita a «Empezar Rewind») o silenciado globalmente.
 * Si el audio está disponible no renderiza nada.
 */
export function AudioFallbackNotice({ audioUnlocked, muted, onEnableAudio }: Props) {
  if (audioUnlocked && !muted) return null;

  return (
    <p className="mt-3 flex items-center gap-2 font-mono text-[11px] tracking-[0.14em] text-lav-300 uppercase">
      <VolumeX className="h-3.5 w-3.5 shrink-0" aria-hidden />
      {!audioUnlocked ? (
        <>
          Sin audio:{' '}
          <button
            type="button"
            onClick={onEnableAudio}
            className="underline underline-offset-4 transition-colors hover:text-turq-300"
          >
            desbloquéalo con «Empezar Rewind»
          </button>
        </>
      ) : (
        'Silenciado — usa el botón flotante para activar el sonido'
      )}
    </p>
  );
}
