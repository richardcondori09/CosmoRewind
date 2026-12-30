import { Volume2, VolumeX } from 'lucide-react';
import { useAudio } from '@/state/audio/AudioContext';
import { cn } from '@/lib/cn';

/**
 * Mute/Unmute global flotante. Lee/escribe el estado único de audio;
 * los vídeos de la página reaccionan al mismo `muted` (un solo source of truth).
 */
export function FloatingAudioButton() {
  const { muted, audioUnlocked, toggleMuted } = useAudio();
  const Icon = muted ? VolumeX : Volume2;

  return (
    <button
      onClick={() => void toggleMuted()}
      aria-label={muted ? 'Activar sonido' : 'Silenciar'}
      aria-pressed={!muted}
      className={cn(
        'fixed bottom-5 right-5 z-50 flex h-13 w-13 items-center justify-center rounded-full border p-3.5 shadow-lg backdrop-blur-md transition-all duration-300 active:scale-95',
        muted
          ? 'border-white/10 bg-matte-900/80 text-pearl-400 hover:text-pearl-100'
          : 'border-turq-400/50 bg-turq-400/15 text-turq-300 shadow-[0_0_18px_rgba(46,196,182,0.35)]',
      )}
    >
      <Icon className="h-5 w-5" aria-hidden />
      <span className="sr-only">
        {audioUnlocked ? (muted ? 'Sonido desactivado' : 'Sonido activado') : 'Toca para desbloquear el audio'}
      </span>
    </button>
  );
}
