import type { IAudioUnlocker } from '@/domain/audio/audio';

/**
 * Adaptador: crea/reanuda un AudioContext y reproduce un buffer silencioso.
 * Debe invocarse dentro del gesto del usuario para que el navegador lo permita
 * (autoplay policy). Aquí vive el único conocimiento sobre WebAudio.
 */
export class WebAudioUnlocker implements IAudioUnlocker {
  private context: AudioContext | null = null;

  async unlock(): Promise<void> {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;

    this.context ??= new Ctor();
    if (this.context.state === 'suspended') await this.context.resume();

    const source = this.context.createBufferSource();
    source.buffer = this.context.createBuffer(1, 1, this.context.sampleRate);
    source.connect(this.context.destination);
    source.start(0);
  }
}
