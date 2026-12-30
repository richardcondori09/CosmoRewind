import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { PencilLine, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useDragScroll } from '@/lib/useDragScroll';
import { PoolManager } from './PoolManager';

/**
 * El pool NO aparece en la página principal: se edita desde este modal,
 * abierto con el botón «Edición de pool» de la vista Torneo.
 */
export function PoolEditorModal({
  open,
  onClose,
  children,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const dragScroll = useDragScroll<HTMLDivElement>();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  // Portal a <body>: los ancestros con transform (reveal GSAP) anclarían
  // el `fixed` a su caja y desplazarían la ventana fuera de su sitio.
  return createPortal(
    <div
      ref={dragScroll.ref}
      role="dialog"
      aria-modal="true"
      aria-label="Edición de pool"
      className="fixed inset-0 z-[70] overflow-y-auto bg-night-950/90 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={dragScroll.onMouseDown}
      onClick={() => {
        if (!dragScroll.didDrag()) onClose();
      }}
    >
      <div
        className="mx-auto my-4 w-full max-w-5xl rounded-3xl border border-white/[0.09] bg-night-900 p-5 sm:my-8 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar edición de pool"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-pearl-100 transition-colors hover:border-turq-400/60 hover:text-turq-300 focus-visible:ring-2 focus-visible:ring-turq-400/70 focus-visible:outline-none"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

/** Botón «Edición de pool» + modal. `poolKind` elige qué pool se edita (torneo o tierlist). */
export function PoolEditorButton({
  poolKind = 'tournament',
}: {
  poolKind?: 'tournament' | 'tierlist';
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="ghost" onClick={() => setOpen(true)}>
        <PencilLine className="h-4 w-4" aria-hidden /> Edición de pool
      </Button>
      <PoolEditorModal open={open} onClose={() => setOpen(false)}>
        <PoolManager poolKind={poolKind} />
      </PoolEditorModal>
    </>
  );
}
