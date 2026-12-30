/** Puerto de scroll: Lenis queda detrás de esta interfaz (DIP / sustituible en tests). */
export interface IScrollEngine {
  init(): void;
  destroy(): void;
  /** Desplaza hasta un selector CSS, un elemento o una posición (px). */
  scrollTo(target: string | HTMLElement | number): void;
}
