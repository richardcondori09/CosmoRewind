/**
 * Dominio de audio — puerto (interfaz) + estado.
 * El estado no conoce cómo se desbloquea el audio en el navegador (DIP):
 * eso lo resuelve un adaptador en infrastructure/.
 */
export interface AudioState {
  /** true tras el gesto del usuario ("Empezar Rewind"). Requerido por autoplay policies. */
  audioUnlocked: boolean;
  /** Silencio global aplicado a toda la página (vídeos, etc.). */
  muted: boolean;
  /** true mientras el Rewind secuencial recorre los clips (al terminar el último se corta). */
  rewindPlaying: boolean;
  /** true cuando la última secuencia llegó al final (sonido cortado hasta reiniciar). */
  rewindFinished: boolean;
}

/** Puerto: desbloquea el contexto de audio dentro de un gesto del usuario. */
export interface IAudioUnlocker {
  unlock(): Promise<void>;
}

export type AudioAction =
  | { type: 'UNLOCK' }
  | { type: 'TOGGLE_MUTED' }
  | { type: 'SET_MUTED'; muted: boolean }
  | { type: 'START_REWIND' }
  | { type: 'FINISH_REWIND' };

export const initialAudioState: AudioState = {
  audioUnlocked: false,
  muted: true,
  rewindPlaying: false,
  rewindFinished: false,
};

export function audioReducer(state: AudioState, action: AudioAction): AudioState {
  switch (action.type) {
    case 'UNLOCK':
      return { ...state, audioUnlocked: true };
    case 'TOGGLE_MUTED':
      return { ...state, muted: !state.muted };
    case 'SET_MUTED':
      return { ...state, muted: action.muted };
    case 'START_REWIND':
      return { ...state, audioUnlocked: true, muted: false, rewindPlaying: true, rewindFinished: false };
    case 'FINISH_REWIND':
      // Corte total: termina la secuencia y se corta el sonido (mute forzado);
      // el botón flotante solo puede volver a mutear/desmutear, no reanuda la cinta.
      return { ...state, rewindPlaying: false, rewindFinished: true, muted: true };
  }
}
