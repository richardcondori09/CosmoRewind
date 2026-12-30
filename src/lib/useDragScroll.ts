import { useCallback, useEffect, useRef } from 'react';
import type { MouseEvent as ReactMouseEvent } from 'react';

/**
 * Arrastre de mouse para desplazar contenedores con scroll (modales):
 * la rueda no es la única vía — se agarra y se arrastra en cualquier
 * dirección. Ignora inicios sobre controles interactivos y suprime el
 * clic posterior si hubo arrastre (para no cerrar el modal al soltar).
 */
export function useDragScroll<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T | null>(null);
  const drag = useRef<{ startY: number; startX: number; scrollTop: number; scrollLeft: number } | null>(null);
  const movedRef = useRef(false);

  const onMouseDown = useCallback((e: ReactMouseEvent<T>): void => {
    const el = ref.current;
    if (!el || e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button, a, input, textarea, select, iframe, [role="button"]')) return;
    drag.current = {
      startY: e.clientY,
      startX: e.clientX,
      scrollTop: el.scrollTop,
      scrollLeft: el.scrollLeft,
    };
    movedRef.current = false;
    el.style.cursor = 'grabbing';
  }, []);

  useEffect(() => {
    const onMove = (e: globalThis.MouseEvent): void => {
      const el = ref.current;
      const d = drag.current;
      if (!el || !d) return;
      const dy = e.clientY - d.startY;
      const dx = e.clientX - d.startX;
      if (Math.abs(dy) + Math.abs(dx) > 4) movedRef.current = true;
      el.scrollTop = d.scrollTop - dy;
      el.scrollLeft = d.scrollLeft - dx;
    };
    const onUp = (): void => {
      if (drag.current) {
        drag.current = null;
        if (ref.current) ref.current.style.cursor = '';
        // Pequeño respiro para que el click posterior vea movedRef=true.
        window.setTimeout(() => {
          movedRef.current = false;
        }, 80);
      }
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, []);

  /** true si el último gesto fue un arrastre (para ignorar el click de cierre). */
  const didDrag = useCallback((): boolean => movedRef.current, []);

  return { ref, onMouseDown, didDrag };
}
