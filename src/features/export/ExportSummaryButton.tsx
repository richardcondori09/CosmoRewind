import { lazy, Suspense, useState } from 'react';
import { Camera } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { ExportVariant } from './ShareSummaryModal';

/** html-to-image solo se descarga al abrir el resumen (chunk lazy). */
const ShareSummaryModal = lazy(() => import('./ShareSummaryModal'));

/** Botón autocontenido: cada sección exporta SOLO su resumen (torneo anime/opening/ending o tierlist). */
export function ExportSummaryButton({ variant }: { variant: ExportVariant }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="ghost" onClick={() => setOpen(true)}>
        <Camera className="h-4 w-4" aria-hidden /> Resumen PNG
      </Button>
      {open && (
        <Suspense fallback={null}>
          <ShareSummaryModal open={open} onClose={() => setOpen(false)} variant={variant} />
        </Suspense>
      )}
    </>
  );
}
