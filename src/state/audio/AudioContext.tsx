import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useReducer,
  type ReactNode,
} from 'react';
import {
  audioReducer,
  initialAudioState,
  type AudioState,
  type IAudioUnlocker,
} from '@/domain/audio/audio';
import { WebAudioUnlocker } from '@/infrastructure/audio/WebAudioUnlocker';

export interface AudioApi extends AudioState {
  /** Marca audioUnlocked=true tras desbloquear el audio en el gesto actual. */
  startRewind: () => Promise<void>;
  /** Desbloquea audio y arranca la secuencia del Rewind (clip 1…7 con sonido). */
  startRewindSequence: () => Promise<void>;
  /** Corta la secuencia y el sonido al terminar el último clip. */
  finishRewind: () => void;
  /** Mute forzoso global: NO detiene la secuencia, solo silencia/reanuda el sonido. */
  toggleMuted: () => Promise<void>;
}

const AudioContext = createContext<AudioApi | null>(null);

/**
 * Store global de audio. Depende del puerto IAudioUnlocker (inyectado),
 * nunca de WebAudio directamente — sustituible en tests (DIP).
 */
export function AudioProvider({
  children,
  unlocker = new WebAudioUnlocker(),
}: {
  children: ReactNode;
  unlocker?: IAudioUnlocker;
}) {
  const [state, dispatch] = useReducer(audioReducer, initialAudioState);

  const startRewind = useCallback(async () => {
    await unlocker.unlock();
    dispatch({ type: 'UNLOCK' });
    dispatch({ type: 'SET_MUTED', muted: false });
  }, [unlocker]);

  const startRewindSequence = useCallback(async () => {
    await unlocker.unlock();
    dispatch({ type: 'START_REWIND' });
  }, [unlocker]);

  const finishRewind = useCallback(() => {
    dispatch({ type: 'FINISH_REWIND' });
  }, []);

  const toggleMuted = useCallback(async () => {
    if (state.muted && !state.audioUnlocked) await startRewind();
    else dispatch({ type: 'TOGGLE_MUTED' });
  }, [state.muted, state.audioUnlocked, startRewind]);

  const api = useMemo<AudioApi>(
    () => ({ ...state, startRewind, startRewindSequence, finishRewind, toggleMuted }),
    [state, startRewind, startRewindSequence, finishRewind, toggleMuted],
  );

  return <AudioContext.Provider value={api}>{children}</AudioContext.Provider>;
}

export function useAudio(): AudioApi {
  const ctx = useContext(AudioContext);
  if (!ctx) throw new Error('useAudio debe usarse dentro de <AudioProvider>.');
  return ctx;
}
