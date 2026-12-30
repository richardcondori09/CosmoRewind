import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Foco por intersección: marca como "en foco" el elemento cuyo centro cruza
 * la banda central del viewport (rootMargin -45%/−45%). Solo un elemento
 * puede estar en foco a la vez; al salir de la banda deja de estarlo.
 * Genérico y reutilizable: registra nodos con `register(id)(el)` (callback ref).
 */
export function useCenterFocus<T extends HTMLElement = HTMLElement>(ids: readonly string[]) {
  const idsKey = ids.join(','); // dep estable aunque el array se recree en cada render
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const nodesRef = useRef(new Map<string, T>());

  const register = useCallback(
    (id: string) =>
      (el: T | null): void => {
        if (el) nodesRef.current.set(id, el);
        else nodesRef.current.delete(id);
      },
    [],
  );

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setFocusedId(entry.target.getAttribute('data-focus-id'));
          }
        }
      },
      // Banda central del 10% del viewport: el card que la pisa es EL foco.
      { rootMargin: '-45% 0px -45% 0px', threshold: 0 },
    );

    nodesRef.current.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [idsKey]);

  return { focusedId, register };
}
